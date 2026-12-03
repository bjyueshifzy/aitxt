import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { offlineEdition } from './build/offline-edition.js'

export default defineConfig({
  plugins: [react(), offlineEdition()],
  server: { host: '0.0.0.0', port: 3000, strictPort: true },
  preview: { host: '0.0.0.0', port: 3000, strictPort: true },
})
