import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { app } from "electron";
import type { Browser, BrowserContext, Page, StorageState } from "playwright";
import { chromium } from "playwright";

import type {
  BrowserLoginResult,
  BrowserManualLoginOptions,
  BrowserSessionStatus,
  BrowserSessionValidationOptions,
} from "../../types/platform/browser-platform";

const DEFAULT_TTL_MS = 24 * 60 * 60_000;
const DEFAULT_LOGIN_TIMEOUT_MS = 5 * 60_000;
const VERIFY_POLL_INTERVAL_MS = 500;

interface PersistedSessionSnapshot {
  loginUrl: string;
  origin: string;
  ttlMs: number;
  expiresAt: number;
  storageState: StorageState;
  savedAt: string;
}

/**
 * @description 会话状态 类型定义
 */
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
  loginPromise: Promise<BrowserLoginResult> | null;
}

export class BrowserPlatformSession {
  private readonly platformLabel: string;

  private readonly state: SessionState = {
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

  constructor(platformLabel: string) {
    this.platformLabel = platformLabel;
  }

  async loginManually(options: BrowserManualLoginOptions): Promise<BrowserLoginResult> {
    return this.runLoginTask(() => this.runManualLogin(options));
  }

  async requireAuthenticatedPage(): Promise<Page> {
    if (this.state.loginPromise) {
      await this.state.loginPromise;
    }

    if (!this.isSessionAlive()) {
      await this.restorePersistedSession().catch(() => undefined);
    }

    if (!this.isSessionAlive()) {
      throw new Error(`${this.platformLabel} login session is missing or expired.`);
    }

    return this.ensureWorkerPage(this.state.origin ?? undefined);
  }

  readSessionStatus(): BrowserSessionStatus {
    return this.getSessionStatus();
  }

  async clearSession() {
    await this.teardownSession();
  }

  private matchesPattern(value: string, pattern?: string): boolean {
    if (!pattern) {
      return false;
    }

    if (pattern.startsWith("/") && pattern.endsWith("/")) {
      return new RegExp(pattern.slice(1, -1)).test(value);
    }

    return value.includes(pattern);
  }

  private resolveOrigin(loginUrl: string): string {
    return new URL(loginUrl).origin;
  }

  private resolveTtl(ttlMs?: number): number {
    return ttlMs && ttlMs > 0 ? ttlMs : DEFAULT_TTL_MS;
  }

  private resolveTimeout(timeoutMs?: number): number {
    return timeoutMs && timeoutMs > 0 ? timeoutMs : DEFAULT_LOGIN_TIMEOUT_MS;
  }

  private clearCleanupTimer() {
    if (!this.state.cleanupTimer) {
      return;
    }

    clearTimeout(this.state.cleanupTimer);
    this.state.cleanupTimer = null;
  }

  private resolveSnapshotFilePath() {
    const dirPath = path.join(app.getPath("userData"), "session-cache");
    mkdirSync(dirPath, { recursive: true });

    return path.join(dirPath, `${this.platformLabel.toLowerCase()}-storage-state.json`);
  }

  private readPersistedSnapshot(): PersistedSessionSnapshot | null {
    try {
      const raw = readFileSync(this.resolveSnapshotFilePath(), "utf-8");
      return JSON.parse(raw) as PersistedSessionSnapshot;
    } catch {
      return null;
    }
  }

  private writePersistedSnapshot(snapshot: PersistedSessionSnapshot) {
    writeFileSync(this.resolveSnapshotFilePath(), JSON.stringify(snapshot, null, 2), "utf-8");
  }

  private clearPersistedSnapshot() {
    rmSync(this.resolveSnapshotFilePath(), { force: true });
  }

  private scheduleExpiryAt(expiresAt: number) {
    this.clearCleanupTimer();

    const remainingMs = expiresAt - Date.now();
    if (remainingMs <= 0) {
      this.state.expiresAt = null;
      void this.teardownSession();
      return;
    }

    this.state.expiresAt = expiresAt;
    this.state.cleanupTimer = setTimeout(() => {
      void this.teardownSession();
    }, remainingMs);
  }

  private async teardownSession() {
    this.clearCleanupTimer();

    const loginBrowser = this.state.loginBrowser;
    const workerBrowser = this.state.workerBrowser;

    this.state.loginBrowser = null;
    this.state.loginContext = null;
    this.state.workerBrowser = null;
    this.state.workerContext = null;
    this.state.loginPage = null;
    this.state.workerPage = null;
    this.state.loginUrl = null;
    this.state.origin = null;
    this.state.expiresAt = null;
    this.clearPersistedSnapshot();

    await Promise.allSettled([
      loginBrowser?.close().catch(() => undefined),
      workerBrowser && workerBrowser !== loginBrowser
        ? workerBrowser.close().catch(() => undefined)
        : undefined,
    ]);
  }

  private isSessionAlive(): boolean {
    return Boolean(
      this.state.expiresAt && Date.now() < this.state.expiresAt && this.state.workerContext
    );
  }

  private scheduleExpiry(ttlMs: number) {
    this.scheduleExpiryAt(Date.now() + ttlMs);
  }

  private getSessionStatus(): BrowserSessionStatus {
    const remainingMs = this.state.expiresAt ? Math.max(this.state.expiresAt - Date.now(), 0) : 0;

    return {
      active: Boolean(this.state.workerBrowser && this.state.workerContext),
      authenticated: this.isSessionAlive(),
      expiresAt: this.state.expiresAt,
      remainingMs,
      loginUrl: this.state.loginUrl,
      loginPageUrl:
        this.state.loginPage && !this.state.loginPage.isClosed()
          ? this.state.loginPage.url()
          : null,
      workerPageUrl:
        this.state.workerPage && !this.state.workerPage.isClosed()
          ? this.state.workerPage.url()
          : null,
    };
  }

  private async createLoginSession(loginUrl: string) {
    if (this.state.loginBrowser || this.state.workerBrowser) {
      await this.teardownSession();
    }

    const browser = await chromium.launch({
      headless: false,
    });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 960 },
    });
    const loginPage = await context.newPage();

    browser.on("disconnected", () => {
      this.state.loginBrowser = null;
      this.state.loginContext = null;
      this.state.loginPage = null;
    });

    this.state.loginBrowser = browser;
    this.state.loginContext = context;
    this.state.loginPage = loginPage;
    this.state.workerBrowser = null;
    this.state.workerContext = null;
    this.state.workerPage = null;
    this.state.loginUrl = loginUrl;
    this.state.origin = this.resolveOrigin(loginUrl);
  }

  private async ensureLoginPage(): Promise<Page> {
    if (!this.state.loginContext) {
      throw new Error(`${this.platformLabel} login session is not initialized.`);
    }

    if (this.state.loginPage && !this.state.loginPage.isClosed()) {
      return this.state.loginPage;
    }

    this.state.loginPage = await this.state.loginContext.newPage();
    return this.state.loginPage;
  }

  private async ensureWorkerPage(seedUrl?: string): Promise<Page> {
    if (!this.state.workerContext) {
      throw new Error(`${this.platformLabel} worker session is not initialized.`);
    }

    if (this.state.workerPage && !this.state.workerPage.isClosed()) {
      return this.state.workerPage;
    }

    const workerPage = await this.state.workerContext.newPage();
    this.state.workerPage = workerPage;

    const initialUrl = seedUrl ?? this.state.origin;
    if (initialUrl) {
      await workerPage.goto(initialUrl, { waitUntil: "domcontentloaded" }).catch(() => undefined);
    }

    return workerPage;
  }

  /**
   * @description 导出登录页面的登录态
   * @param seedUrl
   */
  private async promoteAuthenticatedSession(seedUrl?: string) {
    if (!this.state.loginContext) {
      throw new Error(`${this.platformLabel} login context is missing.`);
    }

    const storageState = await this.state.loginContext.storageState();
    const workerBrowser = await chromium.launch({
      headless: true,
    });
    // 启动后台会话, 注入登录上下文
    const workerContext = await workerBrowser.newContext({
      storageState,
      viewport: { width: 1440, height: 960 },
    });

    workerBrowser.on("disconnected", () => {
      this.clearCleanupTimer();
      this.state.workerBrowser = null;
      this.state.workerContext = null;
      this.state.workerPage = null;
      this.state.loginUrl = null;
      this.state.origin = null;
      this.state.expiresAt = null;
    });

    this.state.workerBrowser = workerBrowser;
    this.state.workerContext = workerContext;
    this.state.workerPage = null;

    await this.ensureWorkerPage(seedUrl);
  }

  private async persistCurrentSession() {
    if (
      !this.state.workerContext ||
      !this.state.loginUrl ||
      !this.state.origin ||
      !this.state.expiresAt
    ) {
      return;
    }

    const storageState = await this.state.workerContext.storageState();
    this.writePersistedSnapshot({
      loginUrl: this.state.loginUrl,
      origin: this.state.origin,
      ttlMs: this.state.ttlMs,
      expiresAt: this.state.expiresAt,
      storageState,
      savedAt: new Date().toISOString(),
    });
  }

  private async restorePersistedSession(expectedOrigin?: string) {
    const snapshot = this.readPersistedSnapshot();
    if (!snapshot) {
      return false;
    }

    if (snapshot.expiresAt <= Date.now()) {
      this.clearPersistedSnapshot();
      return false;
    }

    if (expectedOrigin && snapshot.origin !== expectedOrigin) {
      return false;
    }

    if (this.state.workerBrowser || this.state.loginBrowser) {
      await this.teardownSession();
    }

    const workerBrowser = await chromium.launch({
      headless: true,
    });
    const workerContext = await workerBrowser.newContext({
      storageState: snapshot.storageState,
      viewport: { width: 1440, height: 960 },
    });

    workerBrowser.on("disconnected", () => {
      this.clearCleanupTimer();
      this.state.workerBrowser = null;
      this.state.workerContext = null;
      this.state.workerPage = null;
      this.state.loginUrl = null;
      this.state.origin = null;
      this.state.expiresAt = null;
    });

    this.state.loginBrowser = null;
    this.state.loginContext = null;
    this.state.loginPage = null;
    this.state.workerBrowser = workerBrowser;
    this.state.workerContext = workerContext;
    this.state.workerPage = null;
    this.state.loginUrl = snapshot.loginUrl;
    this.state.origin = snapshot.origin;
    this.state.ttlMs = snapshot.ttlMs;
    this.scheduleExpiryAt(snapshot.expiresAt);

    await this.ensureWorkerPage(snapshot.origin);
    return true;
  }

  private async verifyAuthenticated(
    page: Page,
    loginUrl: string,
    options: BrowserSessionValidationOptions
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

    if (this.matchesPattern(page.url(), options.successUrlPattern)) {
      return true;
    }

    if (options.authCheckUrl) {
      const probe = await page
        .evaluate(
          async ({ authCheckUrl, authCheckResponseIncludes }) => {
            const res = await fetch(authCheckUrl, { credentials: "include" });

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

  private async waitForAuthenticatedPage(
    page: Page,
    loginUrl: string,
    options: BrowserSessionValidationOptions & { loginTimeoutMs?: number }
  ) {
    const timeoutAt = Date.now() + this.resolveTimeout(options.loginTimeoutMs);

    while (Date.now() < timeoutAt) {
      if (await this.verifyAuthenticated(page, loginUrl, options)) {
        return;
      }

      await page.waitForTimeout(VERIFY_POLL_INTERVAL_MS);
    }

    throw new Error(`${this.platformLabel} login was not completed before timeout.`);
  }

  private async runManualLogin(options: BrowserManualLoginOptions): Promise<BrowserLoginResult> {
    const nextOrigin = this.resolveOrigin(options.loginUrl);
    if (this.isSessionAlive() && this.state.origin === nextOrigin) {
      return {
        reused: true,
        status: this.getSessionStatus(),
      };
    }

    const restored = await this.restorePersistedSession(nextOrigin).catch(() => false);
    if (restored && this.isSessionAlive()) {
      return {
        reused: true,
        status: this.getSessionStatus(),
      };
    }

    await this.createLoginSession(options.loginUrl);
    this.state.ttlMs = this.resolveTtl(options.ttlMs);

    const loginPage = await this.ensureLoginPage();
    await loginPage.goto(options.loginUrl, { waitUntil: "domcontentloaded" });
    await this.waitForAuthenticatedPage(loginPage, options.loginUrl, options);
    await this.promoteAuthenticatedSession(loginPage.url());

    this.scheduleExpiry(this.state.ttlMs);
    await this.persistCurrentSession();

    return {
      reused: false,
      status: this.getSessionStatus(),
    };
  }

  private async runLoginTask<T extends BrowserLoginResult>(task: () => Promise<T>): Promise<T> {
    if (this.state.loginPromise) {
      return this.state.loginPromise as Promise<T>;
    }

    const promise = task().finally(() => {
      this.state.loginPromise = null;
    });

    this.state.loginPromise = promise;
    return promise;
  }
}
