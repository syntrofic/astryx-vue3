/**
 * @syntrofic/theme-chocolate — 官方 @astryxdesign/theme-chocolate@0.7.17 的逐字节 vendor（MIT）。
 *
 * 由 `scripts/vendor-theme.mjs` 自动生成，请勿手工编辑。
 * CSS 资产与官方 `dist/theme.css`、`fonts.css`、`fonts/*.woff2` 完全一致
 * （sha256 见同目录 README.md 与 `packages/core/src/styles/VENDORED.json`）。
 *
 * 为什么只导出元信息：官方 `dist/<slug>.js`（`/built` 入口）的主题对象内嵌 React 图标注册表
 * （lucide-react JSX）与 StyleX 令牌表，Vue 版无法直接复用；令牌与组件主题覆盖全部已在
 * theme.css 中，这里只导出主题名 / 显示名 / 颜色模式 / CSS 入口，供 Theme 组件与主题切换器使用。
 */

/** 官方主题名（等同官方 defineTheme({name}) 的 name、theme.css 的 data-astryx-theme）。 */
export const themeName = "chocolate";

/** 官方 displayName（来自 `astryx theme list`）。 */
export const themeDisplayName = "Chocolate";

/** 官方主题描述（来自 `astryx theme list`）。 */
export const themeDescription = "Warm chocolate theme for Astryx - rich brown palette with Fraunces headings, Albert Sans body, and Lucide icons";

/** 官方支持的颜色模式（来自 `dist/source.mjs` 的 colorModes 导出）。 */
export const themeColorModes = ["light","dark"] as const;

/** 主题 CSS 入口。导入顺序：reset → astryx-base → astryx-theme（各表自己注册层顺序）。 */
export const themeCssPath = "@syntrofic/theme-chocolate/theme.css";

/** 主题字体入口（@font-face 定义，字体文件在包内 src/fonts/）。 */
export const themeFontsCssPath = "@syntrofic/theme-chocolate/fonts.css";

/** 官方来源与许可。 */
export const themeSource = {
  package: "@astryxdesign/theme-chocolate",
  version: "0.7.17",
  license: 'MIT' as const,
};

/** 主题元信息（供 Theme 组件 / 主题切换器使用）。 */
export interface ThemeVendorMeta {
  readonly name: string;
  readonly displayName: string;
  readonly description: string;
  readonly colorModes: readonly string[];
  readonly css: string;
  readonly fontsCss: string;
  readonly source: {readonly package: string; readonly version: string; readonly license: string};
}

export const themeMeta: ThemeVendorMeta = {
  name: themeName,
  displayName: themeDisplayName,
  description: themeDescription,
  colorModes: themeColorModes,
  css: themeCssPath,
  fontsCss: themeFontsCssPath,
  source: themeSource,
};

export default themeMeta;
