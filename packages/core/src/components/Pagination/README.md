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
| `as`（自定义 Link 组件） | 同名，通过 Button 的 LinkProvider 兼容 Vue 链接组件 |
| `ref` | `defineExpose({el})` |
| `xstyle` / `className` / `style` / attrs | `xstyle` → 普通 CSS 对象；其余 attrs 透传 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| `input` 变体（可编辑页码框） | ✅ 已实现（Wave 14） | NumberInput（隐藏 label、`entryErrorBehavior="complete"`、`isIntegerOnly`、min/max）+ `Page [n] / N`；`pageSizeOptions` 走 Selector。 |
| `pageSizeOptions` 的页大小选择器 | 已接入 | 选择页大小后先调用 `onPageSizeChange`，再回到第 1 页。 |
| 控件提示 | 接入 Button Tooltip | 启用且可执行的翻页按钮提供对应提示。 |
| `useOptimistic` / announce live region / `useTransition` | 实现方式 | 用户改页时通过共享 live region 播报，异步动作结束后回到受控页状态。 |
| dots 的 roving focus（useListFocus） | 已接入 | 方向键、Home 和 End 移动焦点并选择对应页。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback(generated-english/Pagination)`；全部文案/aria 走 official key（`label`/`first`/`last`/`previous`/`next`/`previousBy`/`nextBy`/`goToPage`/`pageAnnounce`/`pageIndicators`/`count`/`pageOfTotal`）。`pageLabel`/`itemsPerPage`/`goToPageInput`/`ofTotalPages` 已随 `input` 变体落地。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Pagination   # 9 passed
node scripts/parity/parity-dom.mjs Pagination                           # ✅ 11 / ❌ 0
node scripts/parity/parity-css.mjs Pagination                           # keys 20 · ✅ 20 · ❌ 0
```

分页控件从链接切换为按钮时会接回脱落的焦点。原生链接和 LinkProvider 自定义链接
共享同一点击状态判断。`data-testid` 会为输入框派生 `-input` 后缀。
