import { app, BrowserWindow, ipcMain } from "electron";
import { join } from "node:path";
import __cjs_mod__ from "node:module";
const __filename = import.meta.filename;
const __dirname = import.meta.dirname;
const require2 = __cjs_mod__.createRequire(import.meta.url);
const is = {
  dev: !app.isPackaged
};
({
  isWindows: process.platform === "win32",
  isMacOS: process.platform === "darwin",
  isLinux: process.platform === "linux"
});
let mainWindow = null;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: join(__dirname, "../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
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
ipcMain.handle("mhs:capture-init", async (_event, targetUrl) => {
  return new Promise((resolve, reject) => {
    const captureWin = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: { contextIsolation: true }
    });
    const captured = [];
    captureWin.webContents.session.webRequest.onCompleted(
      { urls: ["*://mihuashi.com/api/*", "*://*.mihuashi.com/api/*"] },
      (details) => {
        captured.push({
          url: details.url,
          statusCode: details.statusCode,
          method: details.method,
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
    );
    captureWin.loadURL(targetUrl);
    captureWin.on("closed", () => {
      resolve(captured);
    });
  });
});
ipcMain.handle("backend:fetch", async (_event, path, options) => {
  const base = process.env["BACKEND_URL"] ?? "http://localhost:8000";
  const res = await fetch(`${base}${path}`, options);
  return res.json();
});
