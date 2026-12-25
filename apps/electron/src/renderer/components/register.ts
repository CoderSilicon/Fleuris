import type { App, Component } from 'vue'

const modules = import.meta.glob<{ default: Component }>('./**/*.vue', { eager: true })

function componentName(path: string) {
  const file = path.split('/').pop()?.replace(/\.vue$/, '') || ''
  const base = file.charAt(0).toUpperCase() + file.slice(1)

  return path.includes('/editor/') ? `Editor${base}` : base
}

export function registerGlobalComponents(app: App) {
  for (const [path, module] of Object.entries(modules)) {
    app.component(componentName(path), module.default)
  }
}
