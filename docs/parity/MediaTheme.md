# MediaTheme 一致性报告

- 官方来源：`src/theme/MediaTheme.tsx`、`MediaDarkPage.tsx`、`contrast.ts`、`invertedSurfaceSide.ts`、
  `generateThemeRules.ts` 与 `src/hooks/{useAutoMediaMode,mediaSide}.ts`。
- Vue 实现：`packages/core/src/theme/`。保留同一包装元素和子树，切换 `off` 时移除表面属性。
  `auto` 在 SSR 使用 `fallback`，挂载后从父元素开始读取背景，把半透明层合成到不透明背景，
  以对比度选择 `dark`、`light` 或 `off`。背景图和无法确定底色的页面保留回退行为。
- `MediaDarkPage` 向最近的 MediaTheme 提供深色页面上的表面模式，MediaTheme 对更内层 provider 复位。
  `generateOnMediaCSS` 输出表面令牌、`color-scheme`、组件覆盖，以及深色页面和最近表面的选择器。
- 主题适配规则、HCT 状态角色派生和 iOS Dynamic Type 仍由主题引擎的既有范围约束，详见 [Theme](Theme.md)。
- 本次验收待全团队实施完成后统一运行。
