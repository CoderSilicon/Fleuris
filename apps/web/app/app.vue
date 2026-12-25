<script setup>
import Navbar from './components/Navbar.vue'
import Footer from './components/Footer.vue'
import './styles/globals.css'

const route = useRoute()

const isDashboard = computed(() => (
  route.path === '/dashboard' || route.path.startsWith('/dashboard/')
))

const isEditor = computed(() => /^\/dashboard\/[^/]+\/?$/.test(route.path))

const isAuth = computed(() => (
  route.path === '/login'
  || route.path === '/signup'
  || route.path === '/guest'
  || route.path.startsWith('/auth/')
))

const showNavbar = computed(() => !isEditor.value && !isAuth.value)
const showFooter = computed(() => !isDashboard.value && !isAuth.value)

const siteDescription = 'Fleuris is a local-first knowledge graph for connecting notes, questions, sources, and tasks into one clear point of view.'
const siteKeywords = [
  'Fleuris',
  'knowledge graph',
  'connected notes',
  'visual thinking',
  'idea mapping',
  'mind map alternative',
  'personal knowledge management',
  'local-first notes',
  'graph notes',
  'note linking',
  'thinking workspace',
].join(', ')

useHead({
  title: 'Fleuris',
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' },
  ],
  meta: [
    { name: 'google-site-verification', content: 'NOAPF0IigEsK49O_rSZv9G2yvCRcHe9wPi9fL_j4ing' },
    { name: 'application-name', content: 'Fleuris' },
    { name: 'apple-mobile-web-app-title', content: 'Fleuris' },
    { name: 'description', content: siteDescription },
    { name: 'keywords', content: siteKeywords },
    { property: 'og:site_name', content: 'Fleuris' },
    { property: 'og:title', content: 'Fleuris' },
    { property: 'og:description', content: siteDescription },
    { property: 'og:image', content: '/logo.svg' },
    { name: 'twitter:card', content: 'summary' },
    { name: 'twitter:title', content: 'Fleuris' },
    { name: 'twitter:description', content: siteDescription },
    { name: 'twitter:image', content: '/logo.svg' },
  ],
})
</script>

<template>
  
  <div class="flex min-h-screen flex-col overflow-x-hidden bg-[#0c0c0d] text-[#F5F4EF]">
    <Navbar v-if="showNavbar" theme="dark" />
    <main class="flex-1">
      <NuxtPage />
    </main>
    <Footer v-if="showFooter" />
  </div>
</template>
