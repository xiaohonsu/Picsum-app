import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/picsum-photo-gallery/',  // add this line - should match your repo name
  server: {
    // allow the ngrok host so you can test the site from mobile via ngrok
    allowedHosts: [
      'drouthy-gustier-america.ngrok-free.dev'
    ]
  }
})
