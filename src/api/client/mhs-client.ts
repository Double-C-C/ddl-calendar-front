import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
} from "../../../types/mhs/playwright";
import { BrowserPlatformClient } from "./browser-platform-client";

function requireElectronApi() {
  if (!window.electronAPI) {
    throw new Error(
      "electronAPI is not available in the current runtime. Make sure you are running the Electron app instead of the web-only renderer."
    );
  }

  return window.electronAPI;
}

const mhsClient = new BrowserPlatformClient({
  loginManually: (options: MhsManualLoginOptions): Promise<MhsLoginResult> =>
    requireElectronApi().mhsLoginManually(options),
  fetchData: <T = unknown>(options: MhsFetchRequest): Promise<MhsFetchResponse<T>> =>
    requireElectronApi().mhsFetchData<T>(options),
  fetchDataSilent: <T = unknown>(options: MhsFetchRequest): Promise<MhsFetchResponse<T>> =>
    requireElectronApi().mhsFetchDataSilent<T>(options),
  getSessionStatus: (): Promise<MhsSessionStatus> => requireElectronApi().mhsGetSessionStatus(),
  clearSession: (): Promise<void> => requireElectronApi().mhsClearSession(),
});

export const loginMhsManually = (options: MhsManualLoginOptions) =>
  mhsClient.loginManually(options);
export const fetchMhsData = <T = unknown>(options: MhsFetchRequest) =>
  mhsClient.fetchData<T>(options);
export const fetchMhsDataSilent = <T = unknown>(options: MhsFetchRequest) =>
  mhsClient.fetchDataSilent<T>(options);
export const getMhsSessionStatus = () => mhsClient.getSessionStatus();
export const writeMhsUserSession = (payload: unknown) =>
  requireElectronApi().mhsWriteUserSession(payload);
export const clearMhsSession = () => mhsClient.clearSession();
