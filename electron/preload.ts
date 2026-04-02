import { contextBridge, ipcRenderer } from "electron";

import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
} from "../types/mhs/playwright";

contextBridge.exposeInMainWorld("electronAPI", {
  // 打开米画师登录窗口并抓取接口数据
  mhsCaptureInit: (targetUrl: string) => ipcRenderer.invoke("mhs:capture-init", targetUrl),

  mhsLoginManually: (options: MhsManualLoginOptions): Promise<MhsLoginResult> =>
    ipcRenderer.invoke("mhs:login-manual", options),

  mhsFetchData: <T = unknown>(options: MhsFetchRequest): Promise<MhsFetchResponse<T>> =>
    ipcRenderer.invoke("mhs:fetch-data", options),
  // 后台保持会话, ttl三分钟
  mhsFetchDataSilent: <T = unknown>(options: MhsFetchRequest): Promise<MhsFetchResponse<T>> =>
    ipcRenderer.invoke("mhs:fetch-data-silent", options),

  mhsGetSessionStatus: (): Promise<MhsSessionStatus> => ipcRenderer.invoke("mhs:session-status"),

  mhsWriteUserSession: (payload: unknown): Promise<void> =>
    ipcRenderer.invoke("mhs:write-user-session", payload),

  mhsClearSession: (): Promise<void> => ipcRenderer.invoke("mhs:clear-session"),

  // 调用 Python 后端
  backendFetch: (path: string, options?: RequestInit) =>
    ipcRenderer.invoke("backend:fetch", path, options),
});

console.log("[preload] electronAPI exposed");
