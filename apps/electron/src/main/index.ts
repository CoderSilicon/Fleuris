import { app, BrowserWindow, shell } from 'electron'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { TITLE_BAR_BG, TITLE_BAR_FG, TITLE_BAR_HEIGHT } from '../shared/titlebar'

const isDev = Boolean(process.env.ELECTRON_RENDERER_URL)
const isMac = process.platform === 'darwin'
const isWindows = process.platform === 'win32'

// Windows prefers .ico for the taskbar/window icon; other platforms use the PNG.
const iconIcoPath = fileURLToPath(new URL('../../build/icon.ico', import.meta.url))
const iconPngPath = fileURLToPath(new URL('../../build/icon.png', import.meta.url))
const windowIcon = isWindows && existsSync(iconIcoPath)
  ? iconIcoPath
  : existsSync(iconPngPath)
    ? iconPngPath
    : undefined

// macOS traffic lights are ~16px tall; center them inside the shared header height.
const TRAFFIC_LIGHT_Y = Math.round((TITLE_BAR_HEIGHT - 16) / 2)

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: TITLE_BAR_BG,
    icon: windowIcon,
    
    ...(isMac
      ? {
          titleBarStyle: 'hiddenInset' as const,
          trafficLightPosition: { x: 16, y: TRAFFIC_LIGHT_Y },
        }
      : isWindows
        ? {
            titleBarStyle: 'hidden' as const,
            titleBarOverlay: {
              color: TITLE_BAR_BG,
              symbolColor: TITLE_BAR_FG,
              height: TITLE_BAR_HEIGHT,
            },
          }
        : {
            // Linux keeps the native title bar; the renderer titlebar hides itself there.
            titleBarStyle: 'default' as const,
          }),
    webPreferences: {
      preload: fileURLToPath(new URL('../preload/index.mjs', import.meta.url)),
      contextIsolation: true,
      nodeIntegration: false,
      partition: 'persist:fleuris',
    },
  })

  window.once('ready-to-show', () => window.show())

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  if (isDev) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL as string)
  } else {
    void window.loadFile(fileURLToPath(new URL('../renderer/index.html', import.meta.url)))
  }
}

if (isWindows) app.setAppUserModelId('com.fleuris.app')

void app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (!isMac) app.quit()
})
