import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';

const proxyTarget = process.env.PILOT_PROXY_TARGET || process.env.GALLERY_PROXY_TARGET || 'http://127.0.0.1:4302';

export default defineConfig({
  plugins: [vue()],
  // Same Lightning CSS exclusions as apps/playground: logical-direction selectors
  // and native light-dark() must survive for nested/theme-driven token flips.
  css: {lightningcss: {exclude: 4 | 1048576}},
  resolve: {dedupe: ['vue']},
  server: {
    proxy: {'/api': proxyTarget},
  },
  preview: {
    proxy: {'/api': proxyTarget},
  },
});
