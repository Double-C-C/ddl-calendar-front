import { app, BrowserWindow, ipcMain, session } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// -------------------------------------------------------
// IPC: 打开米画师登录窗口并抓取接口数据
// -------------------------------------------------------
ipcMain.handle('mhs:capture-init', async (_event, targetUrl: string) => {
  return new Promise((resolve, reject) => {
    const captureWin = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: { contextIsolation: true },
    })

    const captured: Record<string, unknown>[] = []

    // 拦截米画师 API 响应
    captureWin.webContents.session.webRequest.onCompleted(
      { urls: ['*://mihuashi.com/api/*', '*://*.mihuashi.com/api/*'] },
      (details) => {
        captured.push({
          url: details.url,
          statusCode: details.statusCode,
          method: details.method,
          timestamp: new Date().toISOString(),
        })
      },
    )

    captureWin.loadURL(targetUrl)

    // 用户关闭窗口时返回抓取结果
    captureWin.on('closed', () => {
      resolve(captured)
    })
  })
})

// -------------------------------------------------------
// IPC: 调用 Python 后端
// -------------------------------------------------------
ipcMain.handle('backend:fetch', async (_event, path: string, options?: RequestInit) => {
  const base = process.env['BACKEND_URL'] ?? 'http://localhost:8000'
  const res = await fetch(`${base}${path}`, options)
  return res.json()
})
