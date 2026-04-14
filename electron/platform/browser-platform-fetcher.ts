/**
 * @description 通用浏览器数据抓取器
 */

import type { Page } from "playwright";

import type {
  BrowserFetchRequest,
  BrowserFetchResponse,
  BrowserSessionStatus,
} from "../../types/platform/browser-platform";

/**
 * @description 通用会话封装器, 用于保持会话状态
 */
interface BrowserPlatformSessionAdapter {
  /**
   * @description 返回具有登录状态的后台页
   * @returns
   */
  requireAuthenticatedPage: () => Promise<Page>;
  readSessionStatus: () => BrowserSessionStatus;
}

/**
 * @description 通用数据抓取器
 */
export class BrowserPlatformFetcher {
  private readonly platformLabel: string;

  private readonly session: BrowserPlatformSessionAdapter;

  constructor(platformLabel: string, session: BrowserPlatformSessionAdapter) {
    this.platformLabel = platformLabel;
    this.session = session;
  }

  /**
   * @description 以认证状态抓取数据
   * @param request
   * @returns
   */
  async fetchWithLoggedInSession<T = unknown>(
    request: BrowserFetchRequest
  ): Promise<BrowserFetchResponse<T>> {
    const page = await this.session.requireAuthenticatedPage();
    const url = this.buildRequestUrl(request, page.url());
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
    ) as Promise<BrowserFetchResponse<T>>;
  }

  async fetchWithExistingSession<T = unknown>(
    request: BrowserFetchRequest
  ): Promise<BrowserFetchResponse<T>> {
    // 去掉session预检查
    // const status = this.session.readSessionStatus();
    // if (!status.authenticated) {
    //   throw new Error(
    //     `${this.platformLabel} login session expired. Please refresh the login session.`
    //   );
    // }

    return this.fetchWithLoggedInSession<T>(request);
  }

  private buildRequestUrl(request: BrowserFetchRequest, pageUrl: string): string {
    const url = new URL(request.baseUrl, pageUrl);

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
}
