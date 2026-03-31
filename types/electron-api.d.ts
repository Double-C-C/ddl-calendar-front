import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
  MhsSilentFetchOptions,
} from "./mhs/playwright";

interface ElectronApi {
  mhsCaptureInit: (targetUrl: string) => Promise<Record<string, unknown>[]>;
  mhsLoginManually: (options: MhsManualLoginOptions) => Promise<MhsLoginResult>;
  mhsFetchData: <T = unknown>(options: MhsFetchRequest) => Promise<MhsFetchResponse<T>>;
  mhsFetchDataSilent: <T = unknown>(options: MhsSilentFetchOptions) => Promise<MhsFetchResponse<T>>;
  mhsGetSessionStatus: () => Promise<MhsSessionStatus>;
  mhsClearSession: () => Promise<void>;
  backendFetch: (path: string, options?: RequestInit) => Promise<unknown>;
}

declare global {
  interface Window {
    electronAPI: ElectronApi;
  }
}

export {};
