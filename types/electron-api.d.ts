import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
} from "./mhs/playwright";

interface ElectronApi {
  mhsCaptureInit: (targetUrl: string) => Promise<Record<string, unknown>[]>;
  mhsLoginManually: (options: MhsManualLoginOptions) => Promise<MhsLoginResult>;
  mhsFetchData: <T = unknown>(options: MhsFetchRequest) => Promise<MhsFetchResponse<T>>;
  mhsFetchDataSilent: <T = unknown>(options: MhsFetchRequest) => Promise<MhsFetchResponse<T>>;
  mhsGetSessionStatus: () => Promise<MhsSessionStatus>;
  mhsWriteUserSession: (payload: unknown) => Promise<void>;
  mhsClearSession: () => Promise<void>;
  backendFetch: (path: string, options?: RequestInit) => Promise<unknown>;

  // 数据库操作
  dbPlatformUserUpsert: (user: {
    platform: string;
    platform_user_id: string;
    name: string | null;
    avatar_url: string | null;
    role: string | null;
    raw_json: string | null;
    updated_at: string;
  }) => Promise<number>;

  dbPlatformUserFind: (
    platform: string,
    platformUserId: string
  ) => Promise<{
    id: number;
    platform: string;
    platform_user_id: string;
    name: string | null;
    avatar_url: string | null;
    role: string | null;
    raw_json: string | null;
    updated_at: string;
  } | undefined>;

  dbPlatformUserFindAll: (platform?: string) => Promise<
    Array<{
      id: number;
      platform: string;
      platform_user_id: string;
      name: string | null;
      avatar_url: string | null;
      role: string | null;
      raw_json: string | null;
      updated_at: string;
    }>
  >;

  dbMhsHireUpsert: (rel: {
    relationship_id: number;
    platform_user_id: string;
    synced_at: string;
    raw_json: string;
  }) => Promise<number>;

  dbMhsHireFindAll: () => Promise<
    Array<{
      id?: number;
      relationship_id: number;
      platform_user_id: string;
      synced_at: string;
      raw_json: string;
    }>
  >;
}

declare global {
  interface Window {
    electronAPI: ElectronApi;
  }
}

export {};