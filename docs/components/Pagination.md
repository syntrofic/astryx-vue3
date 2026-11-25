# Pagination

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Navigation / Pagination · 官方源码 `Pagination`（1079 行）

Pagination lets users step through pages of content. Place it below a table, list, or card grid so users can move forward and backward through results. Pick a variant to match the context: numbered pages for data tables, a count for large lists, compact for tight spaces, or dots for carousels.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `page` | `number` | ✅ | `` | Current page number (1-based). Page 1 is the first page. |
| `onChange` | `(page: number) => void` | ✅ | `` | Called when the page changes. With getPageHref it also runs when a page link is activated: use it there for state or analytics, and do not navigate in it, because the link navigates. |
| `changeAction` | `(page: number) => void \| Promise<void>` |  | `` | Async action on page change. Fires after onChange and uses React transitions for built-in loading state. |
| `getPageHref` | `(page: number, pageSize?: number) => string` |  | `` | Returns the URL of a page. When set, the page number, previous, next, first and last controls render as links to it, so a page opens in a new tab, its address can be copied, and it works before scripts load. onChange still runs when a link is activated. pageSize is the current page size when pageSize or pageSizeOptions is set. The dots, the page box and the page-size selector are not links. For a page-size choice, navigate in onPageSizeChange to the URL of page 1 with the new size, not in the onChange(1) that follows. When onChange navigates for the dots or the page box, leave getPageHref unset in the dots and input variants, or their arrow links navigate twice. In cursor pagination, map the page before or after the current one to the cursor's URL. The destination follows the shared navigation rule described on the Link `href` prop. |
| `as` | `ComponentType` |  | `` | Custom link component for the links getPageHref makes (e.g. Next.js Link). Overrides the LinkProvider default. |
| `totalItems` | `number` |  | `` | Total number of items. Used to calculate page count. Takes precedence over totalPages if both provided. |
| `totalPages` | `number` |  | `` | Total number of pages. Use when you know page count but not item count. |
| `hasMore` | `boolean` |  | `` | Whether more pages exist after the current one. Use for cursor-based pagination where total is unknown. |
| `pageSize` | `number` |  | `10` | Number of items per page. Coerced to a positive integer; non-finite values fall back to the default. |
| `pageSizeOptions` | `number[]` |  | `` | Available page size options. Shows a page size selector dropdown when provided. |
| `onPageSizeChange` | `(pageSize: number) => void` |  | `` | Called when the page size changes. Automatically resets to page 1. |
| `variant` | `'pages' \| 'count' \| 'compact' \| 'dots' \| 'input' \| 'none'` |  | `'pages'` | Visual variant controlling what appears between prev/next buttons. 'pages' shows page number buttons with ellipsis, 'count' shows 'X-Y of Z' text, 'compact' shows 'Page X of Y' (add first/last buttons with hasFirstLast), 'dots' shows dot indicators, 'input' shows an editable page-number box with a leading label ('Page [ n ] / N') flanked by first/last buttons by default (the box needs a known total to clamp against, so it is disabled in cursor/hasMore mode), 'none' shows just prev/next buttons. |
| `pageLabel` | `string` |  | `` | The noun rendered before the editable box in the 'input' variant, e.g. 'Page' or 'Row'. Navigation is always page-based (via onChange); this only relabels the box. Defaults to the localized 'Page'. |
| `hasFirstLast` | `boolean` |  | `true for 'input'; false for 'compact'` | Whether to show first/last («/») double-chevron buttons flanking prev/next. Applies to the 'input' variant (shown unless false) and the 'compact' variant (shown only when true); other variants ignore it. Omitted when the page count is unknown (cursor/hasMore pagination). |
| `step` | `number` |  | `1` | Number of pages the previous/next buttons advance per click. Clamped to the valid page range, so a step that would overshoot lands on the first/last page. When greater than 1, the buttons' accessible names reflect the stride. Non-integer or values < 1 fall back to 1. |
| `siblingCount` | `number` |  | `1` | Number of page buttons to show on each side of the current page. Only applies when variant='pages'. |
| `size` | `'sm' \| 'md'` |  | `'md'` | Size of the pagination controls. |
| `isDisabled` | `boolean` |  | `false` | Whether the component is disabled. |
| `label` | `string` |  | `'Pagination'` | Accessible label for the navigation landmark. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`pagination`、`pager`、`paginator`、`pagenavigation`、`paging`、`paginate`、`pages`、`pagecontrol`

## Vue 用法

# Pagination（分页导航）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Pagination/)
> `Pagination.tsx`（1042 行）、`Pagination.doc.mjs`、`index.ts`。
> 一致性报告：[docs/parity/Pagination.md](../../../../../docs/parity/Pagination.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Pagination.vue` | 分页组件：pages/count/compact/dots/none 变体 + 家族全部样式声明 |
| `Pagination.types.ts` | `PaginationProps` / `PaginationVariant` / `PaginationVariantMap` / `PaginationSize` |
| `paginationRange.ts` | 官方公开导出 `generatePageRange` + 内部类名辅助（SFC 不能具名导出） |
| `Pagination.fixtures.ts` | parity:dom 输入，11 条 fixtures |
| `Pagination.test.ts` | 9 用例：SSR/变体/aria/点击/generatePageRange |
| `index.ts` | 导出 `Pagination` + `generatePageRange` + 类型 |

## DOM 契约（pages 变体）

```html
<nav class="astryx-pagination" data-variant="pages" data-size="md" aria-label="Pagination">
  <div class="astryx-pagination-list" data-variant="pages" data-size="md">
    <button class="astryx-button astryx-pagination-item" data-first="first"
            aria-label="Go to previous page" data-variant="ghost" …>…</button>
    <button class="astryx-button astryx-pagination-item"
            aria-label="Go to page 1">1</button>
    <button class="astryx-button astryx-pagination-item"
            aria-label="Go to page 3" aria-current="page" data-selected="selected">3</button>
    <span aria-hidden="true" class="astryx-pagination-ellipsis">…</span>
    <button class="astryx-button astryx-pagination-item" data-last="last"
            aria-label="Go to next page">…</button>
  </div>
</nav>
```

- 根 `themeProps('pagination', {variant, size})`、列表 `themeProps('pagination-list', …)`
  → `data-variant` / `data-size` 始终输出（主题契约）。
- 每个控件 `themeProps('pagination-item', {selected, first, last})` → `data-selected`
  （当前页）、`data-first` / `data-last`（主题可拼接成条带）。
- 控件复用 `Button`（`variant="ghost"`、`size`、`isIconOnly`），因此按钮内部 DOM
  与官方 Button 完全一致。
- `pages` 的页码序列由官方 `generatePageRange` 生成（含 `…` ellipsis，`aria-hidden`）。
- `count` / `compact` 使用 `Text`（`type=body size=sm color=secondary`）。
- `dots` 变体：`role="radiogroup"`（`aria-label="Page indicators"`）+ 每个点
  `role="radio"`、`aria-label="Page N"`、`aria-checked`、roving `tabindex`
  （当前页 0，其余 -1）、`aria-disabled`。
- `getPageHref` 提供时控件渲染为链接（`<a href>`），`onChange` 仍触发。

## API 映射

| 官方 | Vue 版 |
| --- | --- |
| `page: number`（受控） | 同名 |
| `onChange(page)` | `onChange` prop（也可作为 attrs 透传） |
| `changeAction` | 同名（同步/异步；Vue 不阻塞 UI） |
| `getPageHref(page, pageSize?)` | 同名 |
| `totalItems` / `totalPages` / `hasMore` / `pageSize` | 同名 |
| `variant` / `size` / `label` / `isDisabled` / `step` / `siblingCount` / `hasFirstLast` | 同名 |
| `pageLabel`（input 变体的名词） | 同名（input 变体已实现，Wave 14） |
| `as`（自定义 Link 组件） | 同名（当前仅默认 `<a>`） |
| `ref` | `defineExpose({el})` |
| `xstyle` / `className` / `style` / attrs | `xstyle` → 普通 CSS 对象；其余 attrs 透传 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| `input` 变体（可编辑页码框） | ✅ 已实现（Wave 14） | NumberInput（隐藏 label、`entryErrorBehavior="complete"`、`isIntegerOnly`、min/max）+ `Page [n] / N`；`pageSizeOptions` 走 Selector。 |
| `pageSizeOptions` 的页大小选择器 | **TEMP-PENDING（W10-A08：Selector 已移植，待接线）** | 忽略；`onPageSizeChange` 保留 API。 |
| `tooltip`（启用态控件） | ✅ 已接线（2026-11-25） | 官方在 enabled 控件后渲染 `<template>` 标记（Tooltip 触发器的编译产物）；Vue 版尚未接线、无该标记。因此 parity fixtures 使用 `isDisabled` 的控状态（官方此时不传 tooltip），启用态交互由单测覆盖。 |
| `useOptimistic` / announce live region / `useTransition` | 实现方式 | Vue 用本地 `optimisticPage` ref 先行更新；不渲染 live region 播报。 |
| dots 的 roving focus（useListFocus） | 最小实现 | 当前页是唯一 tab stop；方向键/Home/End 焦点移动未实现。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback(generated-english/Pagination)`；全部文案/aria 走 official key（`label`/`first`/`last`/`previous`/`next`/`previousBy`/`nextBy`/`goToPage`/`pageAnnounce`/`pageIndicators`/`count`/`pageOfTotal`）。`pageLabel`/`itemsPerPage`/`goToPageInput`/`ofTotalPages` 已随 `input` 变体落地。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Pagination   # 9 passed
node scripts/parity/parity-dom.mjs Pagination                           # ✅ 11 / ❌ 0
node scripts/parity/parity-css.mjs Pagination                           # keys 20 · ✅ 20 · ❌ 0
```

## 一致性

# Pagination 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Pagination/`
  `Pagination.tsx`（1042 行）+ `Pagination.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Pagination/`
- 结论：DOM ✅（11 fixtures）/ 样式 ✅（20 style keys，0 ❌）/ 行为 ✅
  （受控页码、点击 onChange、aria-current、dots radiogroup、getPageHref 链接）
- 覆盖：pages（禁用态 3 例、单页、size sm）、count、compact（含 first/last）、
  none、dots、自定义 label、`totalItems=0` → null。
- 已登记偏差：
1. **`input` 变体已接线（2026-11-25，W10-A08）**：复用 `components/NumberInput`
   （隐藏 label + `entryErrorBehavior="complete"` + `statusVariant="tooltip"` +
   `isIntegerOnly` + `min=1/max=totalPages`；入口错误时按官方把宽度加到
   `calc(<size-element> + --spacing-10)`），外围 `Page [n] / N`（`inputLabel` 为
   aria-hidden、总数走 `ofTotalPages`）；无已知总页数（cursor/hasMore）时禁用输入框。
2. **`pageSizeOptions` 已接线（2026-11-25，W10-A08）**：复用 `components/Selector`
   （`label=itemsPerPage`、`isLabelHidden`、`options=String[]`、`value=String(pageSize)`、
   `width=80`），选择后先 `onPageSizeChange(newSize)` 再 `onChange(1)`（官方顺序）。
3. **Tooltip（已接线，2026-11-25）**：启用态上/下一页等 4 个控件透传 `tooltip`（禁用时不传），Button 输出官方同形 `aria-describedby` + 惰性 `<template>` 标记。
     `<template>` 标记；Vue 版无该标记。因此 fixtures 用 `isDisabled` 覆盖
     （官方 disabled 时 `tooltip` 为 undefined，DOM 完全一致），启用态行为用单测覆盖。
  4. `useOptimistic`/`useTransition`/announce live region：Vue 用本地 `optimisticPage`
     ref 先行更新；无 live region 播报。
  5. dots 的 roving focus（方向键/Home/End）未实现（仅当前页为 tab stop）。
  6. i18n 已接入 `useComponentTranslator` + `registerEnglishFallback(generated-english/Pagination)`：
     `label`/`first`/`last`/`previous`/`next`/`previousBy`/`nextBy`/`goToPage`/
     `pageAnnounce`/`pageIndicators`/`count`/`pageOfTotal` 全部走 catalog（英文回退值不变，
     parity:dom 11/11 仍 ✅）。`pageLabel`/`itemsPerPage`/`goToPageInput`/`ofTotalPages`
     属未移植的 `input` 变体：已随模块注册，暂未渲染。
- 未覆盖/后续：input 变体、页大小 Selector、启用态 tooltip 的 `<template>` 标记；
  NumberInput/Selector/Tooltip 移植后补齐。

---

## RTL（Wave 9）

- 首/前/后/末 4 个方向 chevron 对齐官方 `rtlStyles.mirror`：`iconNode()` 已加
  `astryx-pagination__rtl-mirror` 类，本次补上生效的
  `.astryx-pagination__rtl-mirror:is([dir='rtl'] *) { transform: scaleX(-1) }`
  （此前该类没有任何 CSS 规则，RTL 下 chevron 不镜像）。
- 审计：`i18n/rtlWiring.test.ts` 守护「官方每个 mirror call site 都有等价实现」。
- 已知非 RTL 差异：官方在可聚焦控件后渲染 `<template>` tooltip 哨兵，本仓库 Tooltip 未接入该
  变体（见上「已登记偏差」）；与方向无关。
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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。