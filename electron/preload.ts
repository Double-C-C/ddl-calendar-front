import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // 打开米画师登录窗口并抓取接口数据
  mhsCaptureInit: (targetUrl: string) => ipcRenderer.invoke('mhs:capture-init', targetUrl),

  // 调用 Python 后端
  backendFetch: (path: string, options?: RequestInit) =>
    ipcRenderer.invoke('backend:fetch', path, options),
})
