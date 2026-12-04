import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: false,
  build: { rollupOptions: { input: ['index.html', 'privacy.html', 'terms.html'] } },
})
