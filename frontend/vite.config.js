import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // public/assets holds the website's own files, so the built app goes to dist/app instead
  build: { assetsDir: 'app' },
  server: {
    // Forward API calls from React (port 5173) to Laravel (port 8000)
    proxy: {
      '/api': 'http://127.0.0.1:8000',
      '/storage': 'http://127.0.0.1:8000',
    },
  },
})