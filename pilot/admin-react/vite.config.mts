import {defineConfig} from 'vite';

const proxyTarget = process.env.PILOT_PROXY_TARGET || process.env.GALLERY_PROXY_TARGET || 'http://127.0.0.1:4301';

export default defineConfig({
  // The copied app intentionally keeps main.tsx byte-identical to the React
  // original. It relies on the modern JSX transform rather than importing React.
  esbuild: {jsx: 'automatic'},
  server: {
    proxy: {'/api': proxyTarget},
  },
  preview: {
    proxy: {'/api': proxyTarget},
  },
});
