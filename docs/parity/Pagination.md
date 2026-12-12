# Pagination 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Pagination/`
  `Pagination.tsx`（1042 行）+ `Pagination.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Pagination/`
- 结论：DOM ✅（11 fixtures）/ 样式 ✅（20 style keys，0 ❌）/ 行为 ✅
  （受控页码、点击 onChange、aria-current、dots radiogroup、getPageHref 链接）
- 覆盖：pages（禁用态 3 例、单页、size sm）、count、compact（含 first/last）、
  none、dots、自定义 label、`totalItems=0` → null。
- `input` 复用 NumberInput 的完整校验和状态提示。`data-testid` 为输入框派生
  `-input` 后缀，保留 Vue 的 `testId` 别名。页大小选择先报告新大小，再将页码重置到 1。
- 分页链接由 Button 和 LinkProvider 渲染。链接目标在当前点击结束前保持稳定。修饰键、
  其他窗口目标和被安全检查拒绝的链接不会更新当前页。链接与按钮互换时，仅在旧节点
  移除且焦点脱落时恢复焦点。
- dots 通过共享列表焦点导航响应方向键、Home 和 End。页变更使用共享播报通道；
  `changeAction` 待定时仍可继续导航。Vue 保留可省略的 `onChange`，官方类型要求提供。
- NumberInput、Selector、Tooltip 的浏览器交互仍需复核。

---

## RTL（Wave 9）

- 首/前/后/末 4 个方向 chevron 对齐官方 `rtlStyles.mirror`：`iconNode()` 已加
  `astryx-pagination__rtl-mirror` 类，本次补上生效的
  `.astryx-pagination__rtl-mirror:is([dir='rtl'] *) { transform: scaleX(-1) }`
  （此前该类没有任何 CSS 规则，RTL 下 chevron 不镜像）。
- 审计：`i18n/rtlWiring.test.ts` 守护「官方每个 mirror call site 都有等价实现」。
- 0.7.23 中，可执行的翻页按钮通过 `PaginationButton` 复用 Button 的同名提示。SSR 保留 `<template>` 标记，不因同名提示追加描述。禁用或已到达边界的方向按钮不提供该提示。
---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs Pagination` **10/11 ✅**
  （`empty` 两侧均不渲染 DOM，n/a）、最大差异率 0.000%；修复前
  `pages-single-page` 3.309%、`compact-first-last` 2.727% ❌。
- 根因 1（当前页高亮缺失）：官方对 pages 变体的当前页按钮同时传 `isCurrent`（主题属性
  `selected`）和 `xstyle={styles.activePage}`（`background-color: --color-neutral` +
  `font-weight: medium`）。Vue 只传了主题属性、**从未应用**已存在的
  `.astryx-pagination__active-page` 类，页 1 没有任何背景。
- 根因 2（compact 首/末按钮间距多 8px）：官方 `styles.compactFirst/compactLast` 用
  `margin-inline-end/start: calc(-1 * spacing-1)` 把首/末按钮与相邻箭头收紧 4px；Vue 的
  `.astryx-pagination__compact-first/-last` 规则同样存在但未挂类，四个控件之间都是 4px gap
  → 整行宽 210.2px（官方 202.2px）。
- 修法：pages 按钮按 `item === currentPage` 挂 `astryx-pagination__active-page`；
  compact 变体的首/末按钮挂 `astryx-pagination__compact-first/-last`。activePage 写成
  复合选择器 `.astryx-button.astryx-pagination__active-page`（0,2,0）——Button 的
  `.astryx-button[data-variant='ghost']` 是 0,2,0 且声明 transparent，单类会被压过；
  按 docs/02 §15 用复合选择器显式表达「Button 上的 activePage 覆盖 ghost 背景」，
  不依赖样式表拼接顺序。

## P4 接线（2026-11-25，w14-wiring）

- 变体：新增 `input` 分支（官方 switch 的 `case 'input'`）；`showFirstLast` 对
  `input` 默认 true（Vue 布尔 prop 转型会让缺省变 `false`，已用
  `withDefaults({hasFirstLast: undefined})` 保留官方 `?? true` 语义）。
- `pageSizeOptions`：`hasPageSizeOptions = options.length > 0`；root 在 controls 之前
  渲染 `astryx-pagination__page-size-selector`（官方 `justify-content: space-between`）。
- 测试：Pagination 17 例（新增 input 5 例 + pageSizeOptions 3 例）。
- 未扩展 parity fixtures（input/pageSize 的 DOM 依赖 NumberInput/Selector 双侧对比，
  交由 Lead 统一校验时决定是否加入）。
