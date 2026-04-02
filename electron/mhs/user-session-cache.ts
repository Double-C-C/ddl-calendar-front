import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { app } from "electron";

function resolveUserSessionFilePath() {
  const dirPath = path.join(app.getPath("userData"), "session-cache");
  mkdirSync(dirPath, { recursive: true });

  return path.join(dirPath, "mhs-user-session.json");
}

export function writeMhsUserSessionSnapshot(payload: unknown) {
  writeFileSync(
    resolveUserSessionFilePath(),
    JSON.stringify(
      {
        savedAt: new Date().toISOString(),
        payload,
      },
      null,
      2
    ),
    "utf-8"
  );
}

export function readMhsUserSessionSnapshot<T = unknown>(): T | null {
  try {
    const raw = readFileSync(resolveUserSessionFilePath(), "utf-8");
    const parsed = JSON.parse(raw) as { payload?: T };
    return parsed.payload ?? null;
  } catch {
    return null;
  }
}

export function clearMhsUserSessionSnapshot() {
  rmSync(resolveUserSessionFilePath(), { force: true });
}
