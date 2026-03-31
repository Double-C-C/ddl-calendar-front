import type {
  MhsFetchRequest,
  MhsFetchResponse,
  MhsLoginResult,
  MhsManualLoginOptions,
  MhsSessionStatus,
  MhsSilentFetchOptions,
} from "../../types/mhs/playwright";

function requireElectronApi() {
  if (!window.electronAPI) {
    throw new Error(
      "electronAPI is not available in the current runtime. Make sure you are running the Electron app instead of the web-only renderer."
    );
  }

  return window.electronAPI;
}

export function loginMhsManually(options: MhsManualLoginOptions): Promise<MhsLoginResult> {
  return requireElectronApi().mhsLoginManually(options);
}

export function fetchMhsData<T = unknown>(options: MhsFetchRequest): Promise<MhsFetchResponse<T>> {
  return requireElectronApi().mhsFetchData<T>(options);
}

export function fetchMhsDataSilent<T = unknown>(
  options: MhsSilentFetchOptions
): Promise<MhsFetchResponse<T>> {
  return requireElectronApi().mhsFetchDataSilent<T>(options);
}

export function getMhsSessionStatus(): Promise<MhsSessionStatus> {
  return requireElectronApi().mhsGetSessionStatus();
}

export function clearMhsSession(): Promise<void> {
  return requireElectronApi().mhsClearSession();
}
