export interface MhsSessionValidationOptions {
  successUrlPattern?: string;
  successSelector?: string;
  authCheckUrl?: string;
  authCheckResponseIncludes?: string;
}

export interface MhsManualLoginOptions extends MhsSessionValidationOptions {
  loginUrl: string;
  ttlMs?: number;
  loginTimeoutMs?: number;
}

export interface MhsSessionStatus {
  active: boolean;
  authenticated: boolean;
  expiresAt: number | null;
  remainingMs: number;
  loginUrl: string | null;
  loginPageUrl: string | null;
  workerPageUrl: string | null;
}

export interface MhsLoginResult {
  reused: boolean;
  status: MhsSessionStatus;
}

export interface MhsFetchRequest {
  url: string;
  baseUrl?: string;
  method?: string;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  responseType?: "json" | "text";
  timeoutMs?: number;
}

export interface MhsFetchResponse<T = unknown> {
  url: string;
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: T | string | null;
}

export interface MhsSilentFetchOptions {
  login: MhsManualLoginOptions;
  request: MhsFetchRequest;
}
