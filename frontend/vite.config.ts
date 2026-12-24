import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const api = process.env.API_URL ?? 'http://localhost:8080'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'CRM Lite',
        short_name: 'CRM Lite',
        description: 'Clientes, funil de vendas e agenda do seu negócio.',
        lang: 'pt-BR',
        id: '/app',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        background_color: '#17181c',
        theme_color: '#ffc91f',
        categories: ['business', 'productivity'],
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Funil de vendas', url: '/app/funil' },
          { name: 'Tarefas', url: '/app/tarefas' },
          { name: 'Agenda', url: '/app/agenda' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Dados comerciais nunca ficam no cache do navegador.
        navigateFallbackDenylist: [/^\/api/, /^\/scalar/, /^\/openapi/, /^\/health/],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: true, port: 5173, proxy: { '/api': api, '/health': api } },
  test: { environment: 'jsdom', globals: true, setupFiles: './src/test/setup.ts' },
})
