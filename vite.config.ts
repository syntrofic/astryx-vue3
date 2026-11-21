import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const libraryEntries = {
  index: 'src/index.ts',
  variants: 'src/platform/variants.ts',
  map: 'src/map.ts',
  'color-input-group': 'src/components/SColorInputGroup.vue',
  rac: 'src/rac/index.ts',
  'rich-text-editor': 'src/components/SRichTextEditor.vue',
  markdown: 'src/markdown.ts',
  'code-block': 'src/components/SCodeBlock.vue',
  'number-stepper': 'src/components/SNumberStepper.vue',
  'calendar-year-picker': 'src/components/SCalendarYearPicker.vue',
  'date-input-group': 'src/components/SDateInputGroup.vue',
  'empty-state': 'src/components/SEmptyState.vue',
  'header': 'src/components/SHeader.vue',
  'list-box-item': 'src/components/SListBoxItem.vue',
  'list-box-section': 'src/components/SListBoxSection.vue',
  'menu': 'src/components/SMenu.vue',
  'menu-item': 'src/components/SMenuItem.vue',
  'menu-section': 'src/components/SMenuSection.vue',
  'radio': 'src/components/SRadio.vue',
  'switch-group': 'src/components/SSwitchGroup.vue',
  'tag': 'src/components/STag.vue',
}

export default defineConfig(({ mode }) => ({
  plugins: [vue()],
  base: './',
  experimental: mode === 'library' ? {
    renderBuiltUrl(filename, { hostType }) {
      // Library CSS and its font files are emitted in the same directory.
      if (hostType === 'css' && filename.endsWith('.woff2')) return `./${filename}`
    },
  } : undefined,
  css: {
    postcss: {
      plugins: [{
        postcssPlugin: 'syntrofic-font-assets',
        Once(root) {
          root.walkDecls('src', declaration => {
            if (!declaration.source?.input.file?.includes('@fontsource-variable')) return
            declaration.value = declaration.value.replace(/\.woff2(?=[)'"])/g, '.woff2?no-inline')
          })
        },
      }],
    },
  },
  optimizeDeps: {
    include: [
      '@tiptap/core', '@tiptap/pm/state', '@tiptap/vue-3', '@tiptap/vue-3/menus',
      '@tiptap/extensions', '@tiptap/starter-kit', '@tiptap/suggestion', 'markdown-it', 'lowlight', 'embla-carousel', 'maplibre-gl',
    ],
  },
  build: mode === 'library'
    ? {
        lib: {
          entry: libraryEntries,
          formats: ['es'],
          fileName: (_, entryName) => `${entryName}.js`,
          cssFileName: 'style',
        },
        rolldownOptions: { external: id => ['vue', 'reka-ui', '@tanstack/vue-virtual', '@internationalized/date', 'markdown-it', 'lowlight', 'embla-carousel', 'maplibre-gl'].includes(id) || id.startsWith('@tiptap/') },
      }
    : { outDir: 'dist-preview' },
}))
