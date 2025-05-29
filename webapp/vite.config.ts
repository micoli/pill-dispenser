import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const esp32Url = env.VITE_ESP32_URL ?? 'http://192.168.2.173'

  // @ts-ignore
  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg'],
        manifest: {
          name: 'Pill Dispenser',
          short_name: 'PillBox',
          description: 'Interface de gestion du distributeur de médicaments',
          theme_color: '#0ea5e9',
          background_color: '#0f172a',
          display: 'standalone',
          orientation: 'portrait',
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        },
      }),
    ],
    server: {
      proxy: Object.fromEntries(
        ['/data', '/text_sensor', '/sensor', '/switch', '/button'].map((path) => [
          path,
          {
            target: esp32Url,
            changeOrigin: true,
            configure: (proxy: import('http-proxy').Server) => {
              proxy.on('proxyReq', (proxyReq: { removeHeader: (arg0: string) => void }) => {
                proxyReq.removeHeader('cookie');
              });
            },
          },
        ])
      ),
    },
  }
})
