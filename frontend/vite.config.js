import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/chat': 'http://localhost:5000',
      '/session': 'http://localhost:5000',
      '/reset': 'http://localhost:5000',
    }
  }
})
