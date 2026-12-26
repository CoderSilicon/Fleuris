import { defineAsyncComponent, type App, type Component } from 'vue'

// Non-eager glob: each component becomes a separate chunk loaded on first use
// instead of everything landing in the entry bundle.
const modules = import.meta.glob<{ default: Component }>('./**/*.vue')

function componentName(path: string) {
  const file = path.split('/').pop()?.replace(/\.vue$/, '') || ''
  const base = file.charAt(0).toUpperCase() + file.slice(1)

  return path.includes('/editor/') ? `Editor${base}` : base
}

export function registerGlobalComponents(app: App) {
  for (const [path, loader] of Object.entries(modules)) {
    app.component(
      componentName(path),
      defineAsyncComponent(() => loader().then((module) => module.default)),
    )
  }
}
