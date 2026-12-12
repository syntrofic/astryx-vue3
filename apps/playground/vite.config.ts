import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {blogPublication} from './src/website/data/blog-publication';
import {storybookPublication} from './src/website/data/storybook-publication';
import {upstreamServerEndpoints} from './src/website/upstreamServerEndpoints';

const corePackageRoot = fileURLToPath(new URL('../../packages/core/', import.meta.url));
const coreSourceRoot = fileURLToPath(new URL('../../packages/core/src/', import.meta.url));

/**
 * Explicit non-component entries in packages/core/package.json, mapped to the same
 * files their `development` export condition names. Component directories are
 * resolved by existence below, so nested entries such as CodeBlock/languages/java
 * keep working without a hand-maintained component list.
 */
const coreSourceSubpaths: Record<string, string> = {
  'reset.css': 'styles/reset.css',
  'tokens.css': 'styles/tokens.css',
  'tailwind-theme.css': 'styles/tailwind-theme.css',
  theme: 'theme/index.ts',
  i18n: 'i18n/index.ts',
  utils: 'utils/index.ts',
  composables: 'composables/index.ts',
  InteractiveRoleContext: 'composables/interactiveRoleContext.ts',
  SnapPaging: 'components/Carousel/useSnapPaging.ts',
  motion: 'motion/index.ts',
  hooks: 'composables/index.ts',
  'theme/syntax': 'theme/syntax/index.ts',
  'internal/touch': 'internal/touch.ts',
  'internal/gestures': 'composables/gestures/index.ts',
  'internal/chartScales': 'internal/chartScales.ts',
  'internal/touchHitArea.stylex': 'internal/touchHitArea.stylex.ts',
  'internal/indicatorPress.stylex': 'internal/indicatorPress.stylex.ts',
  'internal/clipboard-copy': 'internal/clipboard-copy.ts',
  'internal/calendar-system': 'internal/calendar-system.ts',
  'internal/line-clamp': 'internal/line-clamp.ts',
  'internal/dialog-context': 'internal/dialog-context.ts',
  'internal/page-scroller': 'internal/page-scroller.ts',
  'internal/scroll-anchoring': 'internal/scroll-anchoring.ts',
  'internal/selectable-card': 'internal/selectable-card.ts',
  'internal/committed-ref': 'internal/committed-ref.ts',
  'internal/shared-context': 'internal/shared-context.ts',
  'internal/reorder': 'internal/reorder.ts',
  'internal/spinner-rotor': 'internal/spinner-rotor.ts',
  'internal/virtualization': 'internal/virtualization.ts',
  palette: 'theme/palette/index.ts',
  'Markdown/parser': 'components/Markdown/Markdown.parserEntry.ts',
  'Markdown/utils': 'components/Markdown/Markdown.utils.ts',
  'Markdown/plugins': 'components/Markdown/Markdown.plugins.ts',
  'Markdown/plugin-renderer': 'components/Markdown/Markdown.pluginRendererEntry.ts',
  'Markdown/remark': 'components/Markdown/Markdown.remark.ts',
  'theme/tokens': 'theme/tokens.ts',
  'theme/tokens.stylex': 'theme/tokens.stylex.ts',
  'Calendar/utils': 'components/Calendar/utils.ts',
  'PowerSearch/utils': 'components/PowerSearch/utils.ts',
  'Selector/utils': 'components/Selector/utils.ts',
  'Table/utils': 'components/Table/utils.ts',
  'Typeahead/utils': 'components/Typeahead/utils.ts',
  'Resizable/utils': 'components/Resizable/Resizable.utils.ts',
  'theme/dataTokens.stylex': 'theme/dataTokens.stylex.ts',
  'Layer/layerAnimations.stylex': 'components/Layer/layerAnimations.stylex.ts',
  'Layer/layerTextReset.stylex': 'components/Layer/layerTextReset.stylex.ts',
  'Layer/layerViewportInset.stylex': 'components/Layer/layerViewportInset.stylex.ts',
  'DateInput/tokens.stylex': 'components/DateInput/tokens.stylex.ts',
  'Icon/IconSize.stylex': 'components/Icon/IconSize.stylex.ts',
  'Indicator/indicator.markers.stylex': 'components/Indicator/indicator.markers.stylex.ts',
  'Layout/container.stylex': 'components/Layout/container.stylex.ts',
  'Layout/edgeCompensation.stylex': 'components/Layout/edgeCompensation.stylex.ts',
  'Layout/padding.stylex': 'components/Layout/padding.stylex.ts',
  'NavItem/navItemStyles.stylex': 'components/NavItem/navItemStyles.stylex.ts',
  'Selector/selectorPresentation.stylex': 'components/Selector/selectorPresentation.stylex.ts',
  'Stack/stack.stylex': 'components/Stack/stack.stylex.ts',
  'Stack/stackItem.stylex': 'components/Stack/stackItem.stylex.ts',
  'Text/text.stylex': 'components/Text/text.stylex.ts',
  'utils/focusOutline.stylex': 'utils/focusOutline.stylex.ts',
  'utils/interactionOverlay.stylex': 'utils/interactionOverlay.stylex.ts',
  BaseProps: 'BaseProps.ts',
  naming: 'utils/naming.ts',
};

function existingCoreSource(relative: string): string | null {
  const file = join(coreSourceRoot, relative);
  return existsSync(file) ? file : null;
}

function coreSourceFile(subpath: string): string | null {
  const explicit = coreSourceSubpaths[subpath];
  if (explicit) return existingCoreSource(explicit);

  const generatedLocale = /^locales\/([^/]+)\.generated(?:\.js)?$/u.exec(subpath);
  if (generatedLocale) {
    return existingCoreSource(`i18n/generated-locales/${generatedLocale[1]}.generated.ts`);
  }
  if (/^locales\/[^/]+\.json$/u.test(subpath)) {
    const file = join(corePackageRoot, subpath);
    return existsSync(file) ? file : null;
  }
  if (subpath === 'docs.mjs' || subpath === 'groups.doc.mjs') {
    const file = join(corePackageRoot, subpath);
    return existsSync(file) ? file : null;
  }
  return existingCoreSource(join('components', subpath, 'index.ts'));
}

/**
 * The playground is both a consumer and the development harness for Core. In a
 * production build the package exports otherwise send subpaths to dist while the
 * exact root alias sends the root to src, instantiating two copies of modules with
 * private state. Resolve every source-backed JS subpath to the same src file in
 * both dev and production. Distribution-only aggregate CSS (`styles.css` and
 * `astryx.css`) intentionally continues through package exports; it is CSS only
 * and cannot create a second JS module instance.
 */
function syntroficCoreSourceResolution() {
  return {
    name: 'syntrofic-core-source-resolution',
    enforce: 'pre' as const,
    resolveId(source: string) {
      const theme = /^@syntrofic\/(theme-[a-z0-9-]+)\/(theme|fonts)\.css$/.exec(source);
      if (theme) return join(corePackageRoot, '..', theme[1], 'src', `${theme[2]}.css`);
      if (!source.startsWith('@syntrofic/core/')) return null;
      return coreSourceFile(source.slice('@syntrofic/core/'.length));
    },
  };
}

export default defineConfig({
  plugins: [syntroficCoreSourceResolution(), upstreamServerEndpoints(), vue(), blogPublication(), storybookPublication()],
  // Lightning CSS feature exclusions. DirSelector (4): language and document
  // direction differ. LightDark (1048576): the compiled var() fallback freezes
  // inherited custom properties where they are declared, so nested dark Themes
  // and [data-astryx-media] surfaces cannot flip token values. Native
  // light-dark() is required for those contextual token flips.
  css: {lightningcss: {exclude: 4 | 1048576}},
  build: {
    rolldownOptions: {
      input: ['index.html', 'iframe.html', 'playground-preview.html', 'storybook/index.html', 'storybook/iframe.html']
        .map(file => fileURLToPath(new URL(file, import.meta.url))),
    },
  },
  resolve: {
    // 精确匹配包根（regex 带 $）：主题等子路径（`@syntrofic/theme-neutral/theme.css`）
    // 交给各 package.json 的 `exports` 解析。Core 的 JS 子路径不由这里的通配
    // alias 改写，而由上方 pre resolver 按 package exports 的 development 文件
    // 精确落到 src；这样生产 Storybook 也不会把根入口与子路径拆成两份模块。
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
        find: /^@syntrofic\/lab$/,
        replacement: fileURLToPath(new URL('../../packages/lab/src/index.ts', import.meta.url)),
      },
      {
        find: /^@syntrofic\/theme-neutral$/,
        replacement: fileURLToPath(new URL('../../packages/theme-neutral/src/index.ts', import.meta.url)),
      },
    ],
  },
  server: {port: 5199},
});
