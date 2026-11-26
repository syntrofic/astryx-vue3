import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
import {fileURLToPath} from 'node:url';
import {blogPublication} from './src/website/data/blog-publication';
import {storybookPublication} from './src/website/data/storybook-publication';

export default defineConfig({
  plugins: [vue(), blogPublication(), storybookPublication()],
  // Lightning CSS Features.DirSelector. Language and document direction differ.
  css: {lightningcss: {exclude: 4}},
  build: {
    rolldownOptions: {
      input: ['index.html', 'iframe.html', 'storybook/index.html', 'storybook/iframe.html']
        .map(file => fileURLToPath(new URL(file, import.meta.url))),
    },
  },
  resolve: {
    // 精确匹配包根（regex 带 $）：子路径（`@syntrofic/core/Button`、
    // `@syntrofic/core/reset.css`、`@syntrofic/theme-neutral/theme.css` …）交给各
    // package.json 的 `exports` 解析。此前用字符串 alias 时 Vite 会把
    // `@syntrofic/core` 当前缀命中，`@syntrofic/core/reset.css` 被改写成
    // `packages/core/src/index.ts/reset.css`，playground 构建直接失败。
    alias: [
      {
        find: /^@syntrofic\/charts$/,
        replacement: fileURLToPath(new URL('../../packages/charts/src/index.ts', import.meta.url)),
      },
      {
        find: /^@syntrofic\/vega$/,
        replacement: fileURLToPath(new URL('../../packages/vega/src/index.ts', import.meta.url)),
      },
      {
        find: /^@syntrofic\/richtext$/,
        replacement: fileURLToPath(new URL('../../packages/richtext/src/index.ts', import.meta.url)),
      },
      {
        find: /^@syntrofic\/core$/,
        replacement: fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
      },
      {
        find: /^@syntrofic\/theme-neutral$/,
        replacement: fileURLToPath(new URL('../../packages/theme-neutral/src/index.ts', import.meta.url)),
      },
    ],
  },
  server: {port: 5199},
});
