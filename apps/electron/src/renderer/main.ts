import { createApp, watch } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import { routes } from './router'
import { registerGlobalComponents } from './components/register'
import { useAuth } from './composables/useAuth'
import { useGraphs } from './composables/useGraphs'
import { safeRedirect } from './utils/auth'
import { TITLE_BAR_HEIGHT } from '../shared/titlebar'
import './styles/globals.css'

document.documentElement.dataset.platform = window.fleurisDesktop?.platform || ''
document.documentElement.style.setProperty('--titlebar-height', `${TITLE_BAR_HEIGHT}px`)

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuth()
  await auth.init()

  if (to.path === '/login' && auth.isAuthenticated.value) {
    return safeRedirect(to.query.redirect)
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated.value) {
    return {
      path: '/login',
      query: { redirect: to.fullPath },
    }
  }

  return true
})

// Handle .fl files opened via double-click / "Open With" / drag onto the app.
// File contents are queued until the account scope is ready: graphs are stored
// per-user, so importing before auth.init()/loadScope() would drop the file
// into a null scope — never persisted — and it would be wiped on sign-in.
const graphs = useGraphs()
const auth = useAuth()
const pendingOpenFiles: string[] = []
let openFilesFlushing = false

function drainOpenFiles() {
  while (pendingOpenFiles.length) {
    const content = pendingOpenFiles.shift()!
    try {
      const imported = graphs.importGraph(content)
      void router.push(`/dashboard/${imported.slug}`)
    } catch (error) {
      console.error('Failed to import .fl file:', error)
    }
  }
}

async function flushOpenFiles() {
  if (openFilesFlushing) return
  openFilesFlushing = true

  try {
    await auth.init()
    if (!auth.isAuthenticated.value) return

    graphs.switchAccount()
    drainOpenFiles()
  } finally {
    openFilesFlushing = false
  }
}

// A file that arrived while signed out is imported once a session appears.
watch(() => auth.user.value?.id, (userId) => {
  if (!userId || !pendingOpenFiles.length) return
  graphs.switchAccount()
  drainOpenFiles()
})

const unsubscribeOpenFile = window.fleurisDesktop?.onOpenFile?.((_filePath, content) => {
  pendingOpenFiles.push(content)
  void flushOpenFiles()
})

const appVue = createApp(App)
registerGlobalComponents(appVue)
appVue.use(router)
appVue.mount('#app')

// Tell the main process the renderer is ready to receive .fl files.
// This flushes any files queued during startup.
window.fleurisDesktop?.rendererReady()

// Clean up the IPC listener when the page is torn down.
window.addEventListener('beforeunload', () => {
  unsubscribeOpenFile?.()
})
