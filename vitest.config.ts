import {defineConfig} from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath} from 'node:url';

/**
 * 根 vitest 配置：组件级 SSR 冒烟 + 变体用例。
 * 组件测试文件位于 packages/core/src/components/<Name>/<Name>.test.ts
 */
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@syntrofic/core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
      '@syntrofic/core/': fileURLToPath(new URL('./packages/core/src/', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['packages/core/src/**/*.test.ts', 'scripts/**/*.test.mjs'],
    globals: false,
    css: false,
    server: {deps: {inline: [/@syntrofic/]}},
  },
});
