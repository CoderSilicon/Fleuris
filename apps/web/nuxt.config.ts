import pkg from './package.json'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
  },
  vite: {
    optimizeDeps: {
      include: ['pocketbase'],
    },
  },
  routeRules: {
    '/signin': { redirect: '/login' },
  },
  runtimeConfig: {
    public: {
      appVersion: pkg.version,
      // URL of the PocketBase server (e.g. http://localhost:8090).
      // Runtime override works via NUXT_PUBLIC_POCKETBASE_URL.
      pocketbaseUrl: process.env.POCKETBASE_URL,
    },
  },
})
