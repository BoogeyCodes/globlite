import { defineConfig } from 'vite'

// The playground app lives in `web/` and imports the library directly from `src/`.
// It builds to `dist-web/` (gitignored) so it never mixes with the library's `dist/`.
export default defineConfig({
  root: 'web',
  base: './',
  build: {
    outDir: '../dist-web',
    emptyOutDir: true,
  },
})
