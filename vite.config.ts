import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pagesBasePath = process.env.PAGES_BASE_PATH
const base = pagesBasePath
  ? `${pagesBasePath.replace(/\/+$/, '')}/`
  : '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
