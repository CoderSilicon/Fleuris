import { app, BrowserWindow, shell, ipcMain } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { TITLE_BAR_BG, TITLE_BAR_FG, TITLE_BAR_HEIGHT } from '../shared/titlebar'

const isDev = Boolean(process.env.ELECTRON_RENDERER_URL)
const isMac = process.platform === 'darwin'
const isWindows = process.platform === 'win32'

let mainWindow: BrowserWindow | null = null
let rendererReady = false
const pendingFiles: string[] = []

// Windows prefers .ico for the taskbar/window icon; other platforms use the PNG.
const iconIcoPath = fileURLToPath(new URL('../../assets/icon.ico', import.meta.url))
const iconPngPath = fileURLToPath(new URL('../../assets/icon.png', import.meta.url))
const windowIcon = isWindows && existsSync(iconIcoPath)
  ? iconIcoPath
  : existsSync(iconPngPath)
    ? iconPngPath
    : undefined

// macOS traffic lights are ~16px tall; center them inside the shared header height.
const TRAFFIC_LIGHT_Y = Math.round((TITLE_BAR_HEIGHT - 16) / 2)

function createWindow() {
  mainWindow = new BrowserWindow({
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
      preload: fileURLToPath(new URL('../preload/index.js', import.meta.url)),
      contextIsolation: true,
      nodeIntegration: false,
      partition: 'persist:fleuris',
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow!.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  if (isDev) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL as string)
  } else {
    void mainWindow.loadFile(fileURLToPath(new URL('../renderer/index.html', import.meta.url)))
  }
}

/**
 * Read a .fl file and send its contents to the renderer so the graph can be opened.
 * Queues the file if the renderer isn't ready yet.
 */
function openFlFile(filePath: string): void {
  if (!mainWindow) {
    pendingFiles.push(filePath)
    return
  }

  if (!rendererReady) {
    pendingFiles.push(filePath)
    return
  }

  try {
    const content = readFileSync(filePath, 'utf-8')
    mainWindow.webContents.send('fleuris:open-file', { filePath, content })
  } catch (error) {
    console.error('Failed to open .fl file:', error)
  }
}

/**
 * Flush any queued .fl files to the renderer now that it is ready.
 */
function flushPendingFiles(): void {
  if (!mainWindow || !rendererReady) return
  while (pendingFiles.length) {
    const filePath = pendingFiles.shift()!
    try {
      const content = readFileSync(filePath, 'utf-8')
      mainWindow.webContents.send('fleuris:open-file', { filePath, content })
    } catch (error) {
      console.error('Failed to open queued .fl file:', error)
    }
  }
}

// On Windows, a file dropped onto the executable or opened via "Open with"
// arrives in process.argv when the app is not already running.
const isFlFile = (value: string) => value.toLowerCase().endsWith('.fl')
const launchFileArg = process.argv.find(isFlFile)
if (launchFileArg) {
  openFlFile(launchFileArg)
}

// Ensure only one app instance runs; forward any opened file to the first instance.
const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', (event, argv) => {
    // Someone tried to open a second instance — focus the existing window.
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }

    // Forward the file from the second instance's argv.
    const fileArg = argv.find(isFlFile)
    if (fileArg) {
      openFlFile(fileArg)
    }
  })
}

if (isWindows) app.setAppUserModelId('com.fleuris.app')

void app.whenReady().then(() => {
  createWindow()

  // macOS: "Open With" / double-click when app is already running.
  // Windows/Linux: same event fires when a second instance opens a file.
  app.on('open-file', (event, filePath) => {
    event.preventDefault()
    if (isFlFile(filePath)) {
      openFlFile(filePath)
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Renderer signals it is mounted and ready to receive .fl file contents.
ipcMain.on('fleuris:renderer-ready', () => {
  rendererReady = true
  flushPendingFiles()
})

app.on('window-all-closed', () => {
  if (!isMac) app.quit()
})
