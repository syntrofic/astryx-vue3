import {fileURLToPath} from 'node:url';
import vue from '@vitejs/plugin-vue';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [vue()],
  // Match Core and keep vertical tick labels aligned to their physical edge
  // in charts nested inside a region with a different writing direction.
  css: {lightningcss: {exclude: 4 | 1048576}},
  build: {
    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      formats: ['es'],
      fileName: () => 'index.js',
      cssFileName: 'charts',
    },
    cssCodeSplit: false,
    rollupOptions: {
      external: id => id === 'vue' || id === '@syntrofic/core' || id.startsWith('@syntrofic/core/'),
    },
  },
});
