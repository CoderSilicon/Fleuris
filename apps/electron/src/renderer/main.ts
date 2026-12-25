import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import { routes } from './router'
import { registerGlobalComponents } from './components/register'
import { useAuth } from './composables/useAuth'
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

const app = createApp(App)
registerGlobalComponents(app)
app.use(router)
app.mount('#app')
