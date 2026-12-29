import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Isolasi inti Three. Mengelompokkan addon juga akan menarik
          // semua dependensi transitifnya ke satu berkas di Rolldown.
          if (id.endsWith('/three.core.js')) return 'three-core'
        },
      },
    },
  },
})
