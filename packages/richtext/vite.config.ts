import {fileURLToPath} from 'node:url';
import vue from '@vitejs/plugin-vue';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [vue()],
  // Preserve explicit and inherited direction (Lightning CSS Features.DirSelector).
  css: {lightningcss: {exclude: 4 | 1048576}},
  build: {
    lib: {
      entry: {
        index: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
        markdown: fileURLToPath(new URL('./src/markdown.ts', import.meta.url)),
      },
      formats: ['es'],
      cssFileName: 'richtext',
    },
    cssCodeSplit: false,
    rollupOptions: {
      external: id => id === 'vue' || id === 'lexical' || id.startsWith('@lexical/') ||
        id === '@syntrofic/core' || id.startsWith('@syntrofic/core/'),
    },
  },
});
