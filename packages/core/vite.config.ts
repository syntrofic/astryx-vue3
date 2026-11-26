import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  plugins: [vue()],
  // Preserve explicit and inherited direction (Lightning CSS Features.DirSelector).
  css: {lightningcss: {exclude: 4}},
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    cssCodeSplit: false,
    rollupOptions: {
      external: ['vue'],
      output: {assetFileNames: assetInfo => (assetInfo.name?.endsWith('.css') ? 'core.css' : '[name][extname]')},
    },
  },
});
