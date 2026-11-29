# DropdownMenuSubMenu 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuSubMenu.tsx（1480 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.vue`
- 结论：DOM ✅（parity:dom 7 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuSubMenu.test.ts`）
- 覆盖：默认 / 图标 / 描述 / 禁用 / Spinner / header / footer
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 Indicator 复刻/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuSubMenu.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuSubMenu    # fixtures 全绿
```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：7/7 ❌「尺寸不符」800×32 vs 800×36。

**根因/修法**：与 DropdownMenuItem 同一根因（官方菜单行样式走 Item 的 `xstyle` 最后应用，
被 Item 的 density 规则反压）→ `DropdownMenuItem.vue` 用
`.astryx-item.astryx-dropdown-menu-item[data-size]` 复合选择器表达覆盖方向；SubMenu 组合同一套样式。

**修复后**：7/7 ✅、最大差异率 0.000%。

## 最新源码调整

主菜单和 flyout 共用宽度规则。长度型最小宽度受视口限制，固有尺寸使用首选宽度。flyout 由内层表面限制横向尺寸，锚定层可根据实测宽度选择翻转方向。溢出菜单加入 Tab 顺序。方向与焦点读取锚点所在文档及 Shadow DOM。实际贴边位置和平台焦点待浏览器验收。

flyout 菜单元素自身携带官方 `layerAnimations.end` 入场动画（inline-end 侧
滑入+缩放，transform-origin 读层侧私有变量；RTL keyframe 与减动效 fade 经
`layerAnimationPreferences.css` 的私有变量改写）——flyout 没有独立 popover 表面层，
动画与表面绘制都在菜单元素上（官方 DropdownMenuSubMenu.tsx 同款 `stylex.props(
flyoutStyles.menu, …, layerAnimations.end)`）。

## drill-in 结构移植（2026-11-28 最终批次）

补齐 drill-in 结构样式：plain 分支直传 `role="menu"` 列表（`drillInStyles.list` 逐字：flex column / gap 0.5 step / outline / touch-callout / user-select 抑制，非顶层 `display:none`）；regioned 分支传 `role="dialog"` frame + `regionStyles.menu`（flex growth/shrink、`min-block-size:0`、padding、gap、overflow 状态、`pan-y pinch-zoom` vs `pinch-zoom`、键盘模态焦点环类）。修正：Back chevron 作用域类、region 级 Tab/Escape 键处理（原 frame 级）、plain drill-in 不再独立 overflow 测量、hidden 强制规则、flyout frame 上 root-list-only 声明的补偿性撤销（共享 `regionStyles.menu` 的连带修正）。验证：50/50 测试、parity:css 0❌（7⚠️ 均为已批准 ADR-4 动态值替换）、parity:dom 7/7、Chromium 探针逐属性实证。
