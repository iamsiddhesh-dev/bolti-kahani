import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // The second page is for wrong links. It has its own small script, without the village.
  build: { rolldownOptions: { input: ['index.html', '404.html'] } },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/listen': { target: 'ws://127.0.0.1:8787', ws: true },
      '/villager': { target: 'http://127.0.0.1:8787' },
      '/fairy': { target: 'http://127.0.0.1:8787' },
    },
  },
})
