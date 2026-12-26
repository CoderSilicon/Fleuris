import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('fleurisDesktop', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },

  /**
   * Register a callback that fires when the user opens a .fl file
   * (double-click, "Open With", or drag onto the app).
   */
  onOpenFile(callback: (filePath: string, content: string) => void): () => void {
    const handler = (_event, { filePath, content }: { filePath: string; content: string }) => {
      callback(filePath, content)
    }
    ipcRenderer.on('fleuris:open-file', handler)
    return () => ipcRenderer.off('fleuris:open-file', handler)
  },

  /** Tell the main process the renderer is mounted and ready to receive files. */
  rendererReady(): void {
    ipcRenderer.send('fleuris:renderer-ready')
  },
})
