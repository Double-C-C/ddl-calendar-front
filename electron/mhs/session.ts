import type {
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
} from "../../types/mhs/playwright";

import { BrowserPlatformSession } from "../platform/browser-platform-session";

const mhsSession = new BrowserPlatformSession("MHS");

export async function loginManually(options: MhsManualLoginOptions): Promise<MhsLoginResult> {
  return mhsSession.loginManually(options);
}

export const requireAuthenticatedPage = () => mhsSession.requireAuthenticatedPage();

export function readSessionStatus(): MhsSessionStatus {
  return mhsSession.readSessionStatus();
}

export async function clearSession() {
  await mhsSession.clearSession();
}
