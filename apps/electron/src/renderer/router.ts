import type { RouteRecordRaw } from 'vue-router'

// Pages are lazy-loaded so the editor's canvas/composable stack (~most of the
// bundle) only downloads and parses when a graph is actually opened.
export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: () => import('./pages/login.vue'), meta: { public: true } },
  { path: '/dashboard', component: () => import('./pages/dashboard/index.vue'), meta: { requiresAuth: true } },
  { path: '/dashboard/:slug', component: () => import('./pages/dashboard/[slug].vue'), meta: { requiresAuth: true } },
  { path: '/:pathMatch(.*)*', redirect: '/login' },
]
