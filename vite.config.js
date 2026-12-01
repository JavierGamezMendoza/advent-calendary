import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // En local, /api (subida de fotos) se redirige a la función desplegada en Vercel.
    proxy: {
      '/api': {
        target: process.env.API_PROXY || 'https://advent-calendary.vercel.app',
        changeOrigin: true,
      },
    },
  },
})
