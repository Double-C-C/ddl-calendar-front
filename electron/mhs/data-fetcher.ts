import type { MhsFetchRequest, MhsFetchResponse } from "../../types/mhs/playwright";

import { BrowserPlatformFetcher } from "../platform/browser-platform-fetcher";
import { requireAuthenticatedPage, readSessionStatus } from "./session";

const mhsFetcher = new BrowserPlatformFetcher("MHS", {
  requireAuthenticatedPage,
  readSessionStatus,
});

/**
 * 使用已登录的会话执行网络请求
 * 
 * 该函数会确保用户处于登录状态，如果会话不存在或已过期，则会触发登录流程。
 * 适用于需要认证才能访问的受保护接口。
 * 
 * @template T - 响应数据的类型，默认为 unknown
 * @param request - 浏览器请求配置对象
 * @param request.baseUrl - 请求的基础URL
 * @param request.method - HTTP请求方法，如 get、post、put、delete 等
 * @param request.headers - 自定义请求头信息
 * @param request.query - URL查询参数
 * @param request.body - 请求体数据
 * @param request.responseType - 响应数据类型，可选值为 "json" 或 "text"
 * @param request.timeoutMs - 请求超时时间（毫秒）
 * @returns 返回包含响应信息的Promise对象
 * @returns.url - 实际请求的URL
 * @returns.ok - 请求是否成功（HTTP状态码在200-299之间）
 * @returns.status - HTTP状态码
 * @returns.statusText - HTTP状态文本
 * @returns.headers - 响应头信息
 * @returns.data - 响应数据，类型由泛型T决定
 */
export async function fetchWithLoggedInSession<T = unknown>(
  request: MhsFetchRequest
): Promise<MhsFetchResponse<T>> {
  return mhsFetcher.fetchWithLoggedInSession<T>(request);
}

export async function fetchWithSilentSession<T = unknown>(
  request: MhsFetchRequest
): Promise<MhsFetchResponse<T>> {
  return mhsFetcher.fetchWithExistingSession<T>(request);
}
