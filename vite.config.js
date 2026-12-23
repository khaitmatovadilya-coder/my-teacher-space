import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Для GitHub Pages: base должен быть '/ИМЯ-РЕПОЗИТОРИЯ/'.
// Он берётся из переменной VITE_BASE_PATH (задаётся в GitHub Actions).
// Локально остаётся '/'.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore', 'firebase/storage'],
        },
      },
    },
  },
})
