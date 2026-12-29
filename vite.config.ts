import { defineConfig } from 'vite'
import { existsSync } from 'node:fs'
import { files } from './src/config/assets.ts'

export default defineConfig({
  define:{
    'import.meta.env.GAME_ASSETS':JSON.stringify(Object.values(files).filter(path=>existsSync('public/'+path))),
  },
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
