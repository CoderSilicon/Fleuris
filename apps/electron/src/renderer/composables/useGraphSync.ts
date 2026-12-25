import { watch } from 'vue'
import { useAuth } from './useAuth'
import { useGraphs } from './useGraphs'

const AUTO_SYNC_INTERVAL = 60_000
let started = false

export function startGraphSync() {
  if (started) return
  started = true

  const auth = useAuth()
  const graphs = useGraphs()

  async function bootstrap() {
    await auth.init()
    graphs.switchAccount()

    if (auth.isCloud.value) {
      await graphs.syncNow()
    } else {
      graphs.resetCloud()
    }
  }

  void bootstrap()

  watch(() => auth.user.value?.id, async (userId) => {
    graphs.switchAccount()

    if (userId && auth.isCloud.value) {
      await graphs.syncNow()
    } else {
      graphs.resetCloud()
    }
  })

  function syncIfCloud() {
    if (!auth.isCloud.value || !navigator.onLine) return
    void graphs.syncNow()
  }

  function flushIfCloud() {
    if (!auth.isCloud.value) return
    void graphs.flushPending()
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'visible') syncIfCloud()
    else flushIfCloud()
  }

  window.addEventListener('online', syncIfCloud)
  document.addEventListener('visibilitychange', onVisibilityChange)
  window.setInterval(() => {
    if (document.visibilityState === 'visible') syncIfCloud()
  }, AUTO_SYNC_INTERVAL)
}
