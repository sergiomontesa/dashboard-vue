import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'

/**
 * Configuración de Vite para dashboard-vue (Vue 3 + TS + Tailwind v4).
 *
 * Cambios añadidos en esta versión:
 *  - Plugin oficial de Tailwind v4 (@tailwindcss/vite) para que el @import "tailwindcss";
 *    en src/assets/main.css funcione correctamente (JIT + design tokens).
 *  - Se amplía optimizeDeps para pre‑empaquetar dependencias usadas en runtime.
 *
 * Recuerda:
 *  - Si añades variables nuevas en .env.* con prefijo VITE_ y quieres que estén
 *    disponibles en runtime, no olvides tiparlas en env.d.ts si procede.
 *  - Las constantes __APP_ENV__ / __API_BASE__ ... se inyectan compile‑time (tree-shakeables).
 */

const FALLBACK_BASES: Record<string, string> = {
  development: '/',
  staging: '/staging/',
  test: '/test/',
  production: '/',
}

export default defineConfig(({ mode }) => {
  const root = process.cwd()
  const env = loadEnv(mode, root, '') // sin filtro para poder leer APP_ENV sin prefijo

  const base = env.VITE_BASE_URL || FALLBACK_BASES[mode] || '/'

  return {
    base,
    plugins: [
      vue(),
      tailwind(), // Importante para Tailwind v4
    ],
    resolve: {
      alias: {
        '@': '/src',
        vue: 'vue/dist/vue.esm-bundler.js',
      },
    },
    server: {
      open: true,
      port: 8888,
      host: true,
    },
    build: {
      target: 'es2022',
      sourcemap: true,
    },
    optimizeDeps: {
      include: ['vue', 'vue-router', 'pinia', 'axios'],
    },
    define: {
      __APP_ENV__: JSON.stringify(env.APP_ENV ?? mode),
      __API_BASE__: JSON.stringify(env.VITE_API_BASE || ''),
      __AUTH_API__: JSON.stringify(env.VITE_AUTH_API || ''),
      __ANALYTICS_API__: JSON.stringify(env.VITE_ANALYTICS_API || ''),
    },
  }
})

// Fin del archivo
