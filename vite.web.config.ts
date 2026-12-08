// Demo u browseru (Vercel): ekrani iz src/renderer, baza preko sql.js umesto node-sqlite3-wasm.
import { resolve } from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  root: 'web',
  base: './',
  resolve: {
    alias: {
      '@renderer': resolve('src/renderer/src'),
      'node-sqlite3-wasm': resolve('src/web/sqlite.ts'),
      'node:fs': resolve('src/web/fs.ts')
    }
  },
  plugins: [react(), tailwindcss()],
  build: { outDir: resolve('dist-web'), emptyOutDir: true, target: 'es2022' }
})
