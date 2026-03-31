export interface BrowserSessionValidationOptions {
  successUrlPattern?: string;
  successSelector?: string;
  authCheckUrl?: string;
  authCheckResponseIncludes?: string;
}

export interface BrowserManualLoginOptions extends BrowserSessionValidationOptions {
  loginUrl: string;
  ttlMs?: number;
  loginTimeoutMs?: number;
}

export interface BrowserSessionStatus {
  active: boolean;
  authenticated: boolean;
  expiresAt: number | null;
  remainingMs: number;
  loginUrl: string | null;
  loginPageUrl: string | null;
  workerPageUrl: string | null;
}

export interface BrowserLoginResult {
  reused: boolean;
  status: BrowserSessionStatus;
}

export interface BrowserFetchRequest {
  baseUrl: string;
  method?: "get" | "post" | "put" | "delete" | "options" | string;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  responseType?: "json" | "text";
  timeoutMs?: number;
}

export interface BrowserFetchResponse<T = unknown> {
  url: string;
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: T | string | null;
}
