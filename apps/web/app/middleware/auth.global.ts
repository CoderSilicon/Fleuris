import { safeRedirect } from '~/utils/auth'
import type { NavigationGuardNext } from 'vue-router'

function isDashboardPath(path: string): boolean {
  return path === '/dashboard' || path.startsWith('/dashboard/')
}

/**
 * Auth is compulsory. Cloud and local accounts are both real sessions here;
 * there is no way to reach the dashboard without completing one of them.
 *
 * PocketBase sessions live in browser storage, so this guard runs on the client
 * after `init()` has restored either kind of session.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const { init, isAuthenticated } = useAuth()

  await init()

  if (to.path === '/signin') {
    return navigateTo({ path: '/login', query: to.query })
  }

  const isAuthPage = to.path === '/login' || to.path === '/signup' || to.path === '/guest'

  if (isAuthPage && isAuthenticated.value) {
    return navigateTo(safeRedirect(to.query.redirect))
  }

  if (!isDashboardPath(to.path) || isAuthenticated.value) return

  // Guest is the default entry: it always works, cloud is optional.
  return navigateTo({
    path: '/guest',
    query: { redirect: to.fullPath },
  })
})
