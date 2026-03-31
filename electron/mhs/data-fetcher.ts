import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsSilentFetchOptions,
} from "../../types/mhs/playwright";

import { loginManually } from "./session";
import { requireAuthenticatedPage } from "./session";

const DEFAULT_SILENT_TTL_MS = 3 * 60_000;

function buildRequestUrl(request: MhsFetchRequest, pageUrl: string): string {
  const base = request.baseUrl ?? pageUrl;
  const url = new URL(request.url, base);

  if (request.query) {
    for (const [key, value] of Object.entries(request.query)) {
      if (value === undefined || value === null) {
        continue;
      }

      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

export async function fetchWithLoggedInSession<T = unknown>(
  request: MhsFetchRequest
): Promise<MhsFetchResponse<T>> {
  const page = await requireAuthenticatedPage();
  const url = buildRequestUrl(request, page.url());
  const responseType = request.responseType ?? "json";
  const method = request.method ?? "GET";
  const headers = { ...request.headers };

  if (
    request.body !== undefined &&
    typeof request.body !== "string" &&
    !Object.keys(headers).some((key) => key.toLowerCase() === "content-type")
  ) {
    headers["content-type"] = "application/json";
  }

  return page.evaluate(
    async ({ url, method, headers, body, responseType, timeoutMs }) => {
      const controller = new AbortController();
      const timer =
        timeoutMs && timeoutMs > 0
          ? window.setTimeout(() => controller.abort("Request timeout"), timeoutMs)
          : null;

      try {
        const requestInit: RequestInit = {
          method,
          headers,
          credentials: "include",
          signal: controller.signal,
        };

        if (body !== undefined && method !== "GET" && method !== "HEAD") {
          requestInit.body = typeof body === "string" ? body : JSON.stringify(body);
        }

        const response = await fetch(url, requestInit);

        const responseHeaders = Object.fromEntries(response.headers.entries());
        const rawText = await response.text();
        let data: unknown = rawText;

        if (responseType === "json") {
          data = rawText ? JSON.parse(rawText) : null;
        }

        return {
          url: response.url,
          ok: response.ok,
          status: response.status,
          statusText: response.statusText,
          headers: responseHeaders,
          data,
        };
      } finally {
        if (timer) {
          window.clearTimeout(timer);
        }
      }
    },
    {
      url,
      method,
      headers,
      body: request.body,
      responseType,
      timeoutMs: request.timeoutMs,
    }
  ) as Promise<MhsFetchResponse<T>>;
}

export async function fetchWithSilentSession<T = unknown>(
  options: MhsSilentFetchOptions
): Promise<MhsFetchResponse<T>> {
  await loginManually({
    ...options.login,
    ttlMs: options.login.ttlMs ?? DEFAULT_SILENT_TTL_MS,
  });

  return fetchWithLoggedInSession<T>(options.request);
}
