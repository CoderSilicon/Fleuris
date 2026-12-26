/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}

interface ImportMetaEnv {
  readonly POCKETBASE_URL?: string
  readonly VITE_POCKETBASE_URL?: string
  readonly ELECTRON_RENDERER_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  fleurisDesktop?: {
    platform: string
    versions: {
      electron: string
      chrome: string
      node: string
    }
    onOpenFile?: (callback: (filePath: string, content: string) => void) => () => void
    rendererReady?: () => void
  }
}
