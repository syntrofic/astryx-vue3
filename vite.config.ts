import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [vue()],
  base: './',
  build: mode === 'library'
    ? {
        lib: {
          entry: 'src/index.ts',
          formats: ['es'],
          fileName: 'index',
          cssFileName: 'style',
        },
        rolldownOptions: { external: ['vue', 'reka-ui', '@tanstack/vue-virtual'] },
      }
    : { outDir: 'dist-preview' },
}))
