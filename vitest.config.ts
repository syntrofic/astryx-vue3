import {defineConfig} from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath} from 'node:url';

/**
 * 根 vitest 配置覆盖 UI 工作区和验收脚本。
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: [{
      find: /^@syntrofic\/core$/,
      replacement: fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
    }],
  },
  test: {
    environment: 'jsdom',
    include: ['packages/{core,lab,charts,richtext,vega}/src/**/*.test.ts', 'scripts/**/*.test.mjs'],
    exclude: ['**/node_modules/**', '**/dist/**', 'scripts/theme-editor-preview/**'],
    globals: false,
    css: false,
    server: {deps: {inline: [/@syntrofic/]}},
  },
});
