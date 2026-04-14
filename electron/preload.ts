import { contextBridge, ipcRenderer } from "electron";

import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
} from "../types/mhs/playwright";

export interface PlatformUserRow {
  id: number;
  platform: string;
  platform_user_id: string;
  name: string | null;
  avatar_url: string | null;
  role: string | null;
  raw_json: string | null;
  updated_at: string;
}

export interface MhsHireRelationshipRow {
  id: number;
  platform_user_id: string;
  relationship_id: number;
  project_id: number;
  state: string | null;
  deadline: string | null;
  total_price: number | null;
  raw_json: string;
  synced_at: string;
}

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

  // -------------------------------------------------------
  // 数据库操作
  // -------------------------------------------------------
  dbPlatformUserUpsert: (user: {
    platform: string;
    platform_user_id: string;
    name: string | null;
    avatar_url: string | null;
    role: string | null;
    raw_json: string | null;
    updated_at: string;
  }): Promise<number> => ipcRenderer.invoke("db:platform-user-upsert", user),

  dbPlatformUserFind: (
    platform: string,
    platformUserId: string
  ): Promise<PlatformUserRow | undefined> =>
    ipcRenderer.invoke("db:platform-user-find", platform, platformUserId),

  dbPlatformUserFindAll: (platform?: string): Promise<PlatformUserRow[]> =>
    ipcRenderer.invoke("db:platform-user-find-all", platform),

  dbMhsHireUpsert: (rel: {
    platform_user_id: string;
    relationship_id: number;
    project_id: number;
    state: string | null;
    deadline: string | null;
    total_price: number | null;
    raw_json: string;
    synced_at: string;
  }): Promise<number> => ipcRenderer.invoke("db:mhs-hire-upsert", rel),

  dbMhsHireFindAll: (): Promise<MhsHireRelationshipRow[]> =>
    ipcRenderer.invoke("db:mhs-hire-find-all"),
});

console.log("[preload] electronAPI exposed");
