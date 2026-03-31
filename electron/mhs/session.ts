import type { Browser, BrowserContext, Page } from "playwright";
import { chromium } from "playwright";

import type {
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
  MhsSessionValidationOptions,
} from "../../types/mhs/playwright";

const DEFAULT_TTL_MS = 60_000;
const DEFAULT_LOGIN_TIMEOUT_MS = 5 * 60_000;
const VERIFY_POLL_INTERVAL_MS = 500;

interface SessionState {
  loginBrowser: Browser | null;
  loginContext: BrowserContext | null;
  workerBrowser: Browser | null;
  workerContext: BrowserContext | null;
  loginPage: Page | null;
  workerPage: Page | null;
  loginUrl: string | null;
  origin: string | null;
  ttlMs: number;
  expiresAt: number | null;
  cleanupTimer: NodeJS.Timeout | null;
  loginPromise: Promise<MhsLoginResult> | null;
}

const state: SessionState = {
  loginBrowser: null,
  loginContext: null,
  workerBrowser: null,
  workerContext: null,
  loginPage: null,
  workerPage: null,
  loginUrl: null,
  origin: null,
  ttlMs: DEFAULT_TTL_MS,
  expiresAt: null,
  cleanupTimer: null,
  loginPromise: null,
};

function matchesPattern(value: string, pattern?: string): boolean {
  if (!pattern) {
    return false;
  }

  if (pattern.startsWith("/") && pattern.endsWith("/")) {
    return new RegExp(pattern.slice(1, -1)).test(value);
  }

  return value.includes(pattern);
}

function resolveOrigin(loginUrl: string): string {
  return new URL(loginUrl).origin;
}

function resolveTtl(ttlMs?: number): number {
  return ttlMs && ttlMs > 0 ? ttlMs : DEFAULT_TTL_MS;
}

function resolveTimeout(timeoutMs?: number): number {
  return timeoutMs && timeoutMs > 0 ? timeoutMs : DEFAULT_LOGIN_TIMEOUT_MS;
}

function clearCleanupTimer() {
  if (!state.cleanupTimer) {
    return;
  }

  clearTimeout(state.cleanupTimer);
  state.cleanupTimer = null;
}

async function teardownSession() {
  clearCleanupTimer();

  const loginBrowser = state.loginBrowser;
  const workerBrowser = state.workerBrowser;

  state.loginBrowser = null;
  state.loginContext = null;
  state.workerBrowser = null;
  state.workerContext = null;
  state.loginPage = null;
  state.workerPage = null;
  state.loginUrl = null;
  state.origin = null;
  state.expiresAt = null;

  await Promise.allSettled([
    loginBrowser?.close().catch(() => undefined),
    workerBrowser && workerBrowser !== loginBrowser
      ? workerBrowser.close().catch(() => undefined)
      : undefined,
  ]);
}

function isSessionAlive(): boolean {
  return Boolean(state.expiresAt && Date.now() < state.expiresAt && state.workerContext);
}

function scheduleExpiry(ttlMs: number) {
  clearCleanupTimer();

  state.expiresAt = Date.now() + ttlMs;
  state.cleanupTimer = setTimeout(() => {
    void teardownSession();
  }, ttlMs);
}

function getSessionStatus(): MhsSessionStatus {
  const remainingMs = state.expiresAt ? Math.max(state.expiresAt - Date.now(), 0) : 0;

  return {
    active: Boolean(state.workerBrowser && state.workerContext),
    authenticated: isSessionAlive(),
    expiresAt: state.expiresAt,
    remainingMs,
    loginUrl: state.loginUrl,
    loginPageUrl: state.loginPage && !state.loginPage.isClosed() ? state.loginPage.url() : null,
    workerPageUrl: state.workerPage && !state.workerPage.isClosed() ? state.workerPage.url() : null,
  };
}

async function createLoginSession(loginUrl: string) {
  if (state.loginBrowser || state.workerBrowser) {
    await teardownSession();
  }

  const browser = await chromium.launch({
    headless: false,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
  });
  const loginPage = await context.newPage();

  browser.on("disconnected", () => {
    state.loginBrowser = null;
    state.loginContext = null;
    state.loginPage = null;
  });

  state.loginBrowser = browser;
  state.loginContext = context;
  state.loginPage = loginPage;
  state.workerBrowser = null;
  state.workerContext = null;
  state.workerPage = null;
  state.loginUrl = loginUrl;
  state.origin = resolveOrigin(loginUrl);
}

async function ensureLoginPage(): Promise<Page> {
  if (!state.loginContext) {
    throw new Error("Playwright login session is not initialized");
  }

  if (state.loginPage && !state.loginPage.isClosed()) {
    return state.loginPage;
  }

  state.loginPage = await state.loginContext.newPage();
  return state.loginPage;
}

async function ensureWorkerPage(seedUrl?: string): Promise<Page> {
  if (!state.workerContext) {
    throw new Error("Playwright worker session is not initialized");
  }

  if (state.workerPage && !state.workerPage.isClosed()) {
    return state.workerPage;
  }

  const workerPage = await state.workerContext.newPage();
  state.workerPage = workerPage;

  const initialUrl = seedUrl ?? state.origin;
  if (initialUrl) {
    await workerPage.goto(initialUrl, { waitUntil: "domcontentloaded" }).catch(() => undefined);
  }

  return workerPage;
}

async function promoteAuthenticatedSession(seedUrl?: string) {
  if (!state.loginContext) {
    throw new Error("Login context is missing");
  }

  const storageState = await state.loginContext.storageState();
  const workerBrowser = await chromium.launch({
    headless: true,
  });
  const workerContext = await workerBrowser.newContext({
    storageState,
    viewport: { width: 1440, height: 960 },
  });

  workerBrowser.on("disconnected", () => {
    clearCleanupTimer();
    state.workerBrowser = null;
    state.workerContext = null;
    state.workerPage = null;
    state.loginUrl = null;
    state.origin = null;
    state.expiresAt = null;
  });

  state.workerBrowser = workerBrowser;
  state.workerContext = workerContext;
  state.workerPage = null;

  await ensureWorkerPage(seedUrl);
}

async function verifyAuthenticated(
  page: Page,
  loginUrl: string,
  options: MhsSessionValidationOptions
): Promise<boolean> {
  if (options.successSelector) {
    const visible = await page
      .locator(options.successSelector)
      .first()
      .isVisible()
      .catch(() => false);
    if (visible) {
      return true;
    }
  }

  if (matchesPattern(page.url(), options.successUrlPattern)) {
    return true;
  }

  if (options.authCheckUrl) {
    const probe = await page
      .evaluate(
        async ({ authCheckUrl, authCheckResponseIncludes }) => {
          const res = await fetch(authCheckUrl, {
            credentials: "include",
          });

          if (!res.ok) {
            return false;
          }

          if (!authCheckResponseIncludes) {
            return true;
          }

          const text = await res.text();
          return text.includes(authCheckResponseIncludes);
        },
        {
          authCheckUrl: options.authCheckUrl,
          authCheckResponseIncludes: options.authCheckResponseIncludes,
        }
      )
      .catch(() => false);

    if (probe) {
      return true;
    }
  }

  const loginPath = new URL(loginUrl).pathname;
  if (loginPath.includes("/login")) {
    return !page.url().includes(loginPath);
  }

  return false;
}

async function waitForAuthenticatedPage(
  page: Page,
  loginUrl: string,
  options: MhsSessionValidationOptions & { loginTimeoutMs?: number }
) {
  const timeoutAt = Date.now() + resolveTimeout(options.loginTimeoutMs);

  while (Date.now() < timeoutAt) {
    if (await verifyAuthenticated(page, loginUrl, options)) {
      return;
    }

    await page.waitForTimeout(VERIFY_POLL_INTERVAL_MS);
  }

  throw new Error("Login was not completed before timeout");
}

async function runManualLogin(options: MhsManualLoginOptions): Promise<MhsLoginResult> {
  const nextOrigin = resolveOrigin(options.loginUrl);
  if (isSessionAlive() && state.origin === nextOrigin) {
    return {
      reused: true,
      status: getSessionStatus(),
    };
  }

  await createLoginSession(options.loginUrl);
  state.ttlMs = resolveTtl(options.ttlMs);

  const loginPage = await ensureLoginPage();
  await loginPage.goto(options.loginUrl, { waitUntil: "domcontentloaded" });
  await waitForAuthenticatedPage(loginPage, options.loginUrl, options);
  await promoteAuthenticatedSession(loginPage.url());

  scheduleExpiry(state.ttlMs);

  return {
    reused: false,
    status: getSessionStatus(),
  };
}

async function runLoginTask<T extends MhsLoginResult>(task: () => Promise<T>): Promise<T> {
  if (state.loginPromise) {
    return state.loginPromise as Promise<T>;
  }

  const promise = task().finally(() => {
    state.loginPromise = null;
  });

  state.loginPromise = promise;
  return promise;
}

export async function loginManually(options: MhsManualLoginOptions): Promise<MhsLoginResult> {
  return runLoginTask(() => runManualLogin(options));
}

export async function requireAuthenticatedPage(): Promise<Page> {
  if (state.loginPromise) {
    await state.loginPromise;
  }

  if (!isSessionAlive()) {
    throw new Error("Login session is missing or expired. Call login first.");
  }

  return ensureWorkerPage(state.origin ?? undefined);
}

export function readSessionStatus(): MhsSessionStatus {
  return getSessionStatus();
}

export async function clearSession() {
  await teardownSession();
}
