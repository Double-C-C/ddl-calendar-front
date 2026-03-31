import type { MhsFetchRequest, MhsFetchResponse } from "../../types/mhs/playwright";

import { BrowserPlatformFetcher } from "../platform/browser-platform-fetcher";
import { requireAuthenticatedPage, readSessionStatus } from "./session";

const mhsFetcher = new BrowserPlatformFetcher("MHS", {
  requireAuthenticatedPage,
  readSessionStatus,
});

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
