import { app, BrowserWindow, ipcMain } from "electron";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { is } from "@electron-toolkit/utils";

import type { MhsFetchRequest, MhsManualLoginOptions } from "../types/mhs/playwright";
import { fetchWithLoggedInSession, fetchWithSilentSession } from "./mhs/data-fetcher";
import { clearMhsUserSessionSnapshot, writeMhsUserSessionSnapshot } from "./mhs/user-session-cache";
import { clearSession, loginManually, readSessionStatus } from "./mhs/session";
import { getDb } from "./db";
import {
  PlatformUserRepository,
  MhsHireRelationshipRepository,
} from "./db/repositories";

let mainWindow: BrowserWindow | null = null;

function resolvePreloadPath() {
  const candidates = [
    join(__dirname, "../preload/preload.js"),
    join(__dirname, "../preload/preload.mjs"),
  ];

  const preloadPath = candidates.find((candidate) => existsSync(candidate));
  if (!preloadPath) {
    throw new Error(`Preload bundle not found. Checked: ${candidates.join(", ")}`);
  }

  return preloadPath;
}

function createWindow() {
  const preloadPath = resolvePreloadPath();

  mainWindow = new BrowserWindow({
    width: 800,
    height: 500,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  console.log("[electron] preload path:", preloadPath);
  mainWindow.webContents.on("preload-error", (_event, preloadPath, error) => {
    console.error("[electron] preload error:", preloadPath, error);
  });

  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// -------------------------------------------------------
// IPC: 打开米画师登录窗口并抓取接口数据
// -------------------------------------------------------
ipcMain.handle("mhs:capture-init", async (_event, targetUrl: string) => {
  return new Promise((resolve) => {
    const captureWin = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: { contextIsolation: true },
    });

    const captured: Record<string, unknown>[] = [];

    // 拦截米画师 API 响应
    captureWin.webContents.session.webRequest.onCompleted(
      { urls: ["*://mihuashi.com/api/*", "*://*.mihuashi.com/api/*"] },
      (details) => {
        captured.push({
          url: details.url,
          statusCode: details.statusCode,
          method: details.method,
          timestamp: new Date().toISOString(),
        });
      }
    );

    captureWin.loadURL(targetUrl);

    // 用户关闭窗口时返回抓取结果
    captureWin.on("closed", () => {
      resolve(captured);
    });
  });
});

ipcMain.handle("mhs:login-manual", async (_event, options: MhsManualLoginOptions) => {
  return loginManually(options);
});

ipcMain.handle("mhs:fetch-data", async (_event, options: MhsFetchRequest) => {
  return fetchWithLoggedInSession(options);
});

ipcMain.handle("mhs:fetch-data-silent", async (_event, options: MhsFetchRequest) => {
  return fetchWithSilentSession(options);
});

ipcMain.handle("mhs:session-status", async () => {
  return readSessionStatus();
});

ipcMain.handle("mhs:write-user-session", async (_event, payload: unknown) => {
  writeMhsUserSessionSnapshot(payload);
});

ipcMain.handle("mhs:clear-session", async () => {
  await clearSession();
  clearMhsUserSessionSnapshot();
});

// -------------------------------------------------------
// IPC: 调用 Python 后端
// -------------------------------------------------------
ipcMain.handle("backend:fetch", async (_event, path: string, options?: RequestInit) => {
  const base = process.env["BACKEND_URL"] ?? "http://localhost:8000";
  const res = await fetch(`${base}${path}`, options);
  return res.json();
});

// -------------------------------------------------------
// IPC: 数据库操作
// -------------------------------------------------------
ipcMain.handle("db:platform-user-upsert", async (_event, user) => {
  const db = getDb();
  const repo = new PlatformUserRepository(db);
  return repo.upsert(user);
});

ipcMain.handle(
  "db:platform-user-find",
  async (_event, platform: string, platformUserId: string) => {
    const db = getDb();
    const repo = new PlatformUserRepository(db);
    return repo.findByPlatformAndUserId(platform, platformUserId);
  }
);

ipcMain.handle("db:platform-user-find-all", async (_event, platform?: string) => {
  const db = getDb();
  const repo = new PlatformUserRepository(db);
  return repo.findAll(platform);
});

ipcMain.handle("db:mhs-hire-upsert", async (_event, rel) => {
  const db = getDb();
  const repo = new MhsHireRelationshipRepository(db);
  return repo.upsert(rel);
});

ipcMain.handle("db:mhs-hire-find-all", async () => {
  const db = getDb();
  const repo = new MhsHireRelationshipRepository(db);
  return repo.findAll();
});
