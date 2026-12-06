import { defineConfig, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'

const backend = 'http://localhost:8001'

const proxy: Record<string, ProxyOptions> = {
  '/api': { target: backend, changeOrigin: true },
  '/ws': { target: backend, changeOrigin: true, ws: true },
  '/health': { target: backend, changeOrigin: true },
  '/docs': { target: backend, changeOrigin: true },
  '/openapi.json': { target: backend, changeOrigin: true },
  '/redoc': { target: backend, changeOrigin: true },
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    // Public demo hostnames used by Cloudflare Tunnel.
    allowedHosts: ['.trycloudflare.com'],
    proxy,
  },
  preview: {
    port: 5173,
    host: true,
    allowedHosts: ['.trycloudflare.com'],
    proxy,
  },
})
