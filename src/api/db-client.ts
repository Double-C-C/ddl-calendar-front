import type { MhsHireDbRow, PlatformUserDbRow } from "../types/mhs/db";

function requireElectronApi() {
  if (!window.electronAPI) {
    throw new Error("electronAPI is not available");
  }
  return window.electronAPI;
}

// Platform Users
export async function dbPlatformUserUpsert(user: PlatformUserDbRow): Promise<number> {
  return requireElectronApi().dbPlatformUserUpsert(user);
}

export async function dbPlatformUserFind(
  platform: string,
  platformUserId: string
): Promise<PlatformUserDbRow | undefined> {
  return requireElectronApi().dbPlatformUserFind(platform, platformUserId);
}

export async function dbPlatformUserFindAll(platform?: string): Promise<PlatformUserDbRow[]> {
  return requireElectronApi().dbPlatformUserFindAll(platform);
}

// MHS Hire Relationships
export async function dbMhsHireUpsert(rel: MhsHireDbRow): Promise<number> {
  return requireElectronApi().dbMhsHireUpsert(rel);
}

export async function dbMhsHireFindAll(): Promise<MhsHireDbRow[]> {
  return requireElectronApi().dbMhsHireFindAll();
}
