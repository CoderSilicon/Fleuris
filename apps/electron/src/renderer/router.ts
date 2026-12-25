import type { RouteRecordRaw } from 'vue-router'
import LoginPage from './pages/login.vue'
import DashboardPage from './pages/dashboard/index.vue'
import GraphEditorPage from './pages/dashboard/[slug].vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/login' },
  { path: '/login', component: LoginPage, meta: { public: true } },
  { path: '/dashboard', component: DashboardPage, meta: { requiresAuth: true } },
  { path: '/dashboard/:slug', component: GraphEditorPage, meta: { requiresAuth: true } },
  { path: '/:pathMatch(.*)*', redirect: '/login' },
]
