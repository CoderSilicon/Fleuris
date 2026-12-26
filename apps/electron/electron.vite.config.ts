import { fileURLToPath } from 'node:url'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import vue from '@vitejs/plugin-vue'

const rendererRoot = fileURLToPath(new URL('./src/renderer', import.meta.url))

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      // Sandboxed preload scripts must be CommonJS — an .mjs preload fails
      // with "Cannot use import statement outside a module" and
      // window.fleurisDesktop never gets exposed.
      rollupOptions: {
        output: {
          format: 'cjs',
          entryFileNames: '[name].js',
        },
      },
    },
  },
  renderer: {
    resolve: {
      alias: {
        '~': rendererRoot,
        '@': rendererRoot,
      },
    },
    envPrefix: ['VITE_', 'POCKETBASE_'],
    plugins: [vue()],
  },
})
