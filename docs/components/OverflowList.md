# Overflow List

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Table & List / OverflowList · 官方源码 `OverflowList`（472 行）

A horizontal list that automatically hides items when they exceed the available width. Use OverflowList for breadcrumbs, toolbars, tag lists, or any row that needs to collapse gracefully at smaller sizes.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Items to render. Each child should be a single element. |
| `overflowRenderer` | `(overflowItems: OverflowItem[]) => ReactNode` |  | `` | Render function for the overflow indicator. Receives the list of hidden items (each with child and index). Only called when items are overflowing. |
| `onOverflowChange` | `(overflowItems: OverflowItem[]) => void` |  | `` | Called whenever the collapsed set changes: with the collapsed items once something collapses, and with an empty array once the row widens back out. Membership and order changes report even when the count stays the same; unrelated re-renders and callback identity changes do not. Silent while nothing overflows, including on mount. Use stable React keys for dynamic items. |
| `gap` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `2` | Gap between items as a spacing token step (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10). |
| `minVisibleItems` | `number` |  | `0` | Minimum number of items to always show, even when overflowing. |
| `maxVisibleItems` | `number` |  | `undefined (no cap)` | Maximum number of items to ever show, even when they all fit. The ceiling partner to minVisibleItems; extra items collapse into the overflow indicator. If less than minVisibleItems, the floor wins. |
| `maxRows` | `number` |  | `undefined (single line)` | Wrap items across up to this many rows before collapsing the rest into the overflow indicator. A number, not a boolean. Leave undefined (or set 1) for single-line behavior. Assumes uniform row height. |
| `collapseFrom` | `'start' \| 'end'` |  | `'end'` | Which end to collapse items from when overflow occurs. |
| `behavior` | `'observeSelf' \| 'observeParent'` |  | `'observeSelf'` | Controls which element is measured for available width. 'observeSelf' uses the container's own width. 'observeParent' observes the parent element, useful when the list should stay content-sized while still detecting available space. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object. |

**关键词**：`overflow`、`truncate`、`collapse`、`breadcrumb`、`toolbar`、`tag-list`、`pill-list`、`more`、`clamp`、`responsive`

## Vue 用法

# OverflowList（溢出收起列表）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/OverflowList/)
> `OverflowList.tsx`（~470 行）、`OverflowList.doc.mjs`、`index.ts`。
> 一致性报告：[docs/parity/OverflowList.md](../../../../../docs/parity/OverflowList.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `OverflowList.vue` | 隐藏测量容器 + 可见容器 + 溢出指示器插槽 + 全部样式声明 |
| `OverflowList.types.ts` | `OverflowListProps` / `OverflowItem` |
| `OverflowList.fixtures.ts` | parity:dom 输入（8 条，子项用元素 schema） |
| `OverflowList.test.ts` | 3 用例：双容器 SSR、gap 类、`#overflow` 测量副本 |
| `index.ts` | 导出组件/类型 |

## DOM 契约

```html
<div aria-hidden="true" inert class="<内部 measure 类>">全部子项 + 指示器测量副本</div>
<div class="astryx-overflow-list">
  可见子项 …
  <!-- 溢出指示器：collapseFrom='start' 时在最前，'end' 时在最后 -->
</div>
```

- 稳定类 `astryx-overflow-list`（官方 `themeProps('overflow-list')`，无 data 属性）。
- 隐藏测量容器：`aria-hidden="true"` + `inert`，渲染全部子项（与官方逐字符一致）；
  提供 `#overflow` 时额外渲染一个指示器测量副本（官方 `measureIndicator`）。
- `gap` 反射为内部 gap 类（`.astryx-overflow-list__<step>`）；
  `behavior='observeParent'` 且有溢出时加 `fill-parent` 类；`maxRows>1` 时加
  `height` 类（`max-height: var(--astryx-overflow-list-max-height)`，运行时写入）。

## API 映射

| 官方 | Vue 版 |
| --- | --- |
| `children: ReactNode` | 默认插槽 |
| `gap` / `minVisibleItems` / `maxVisibleItems` / `maxRows` / `collapseFrom` / `behavior` | 同名 |
| `overflowRenderer(overflowItems)` | `#overflow` 作用域插槽，槽参数为 `OverflowItem[]`（与官方回调参数一致） |
| `onOverflowChange(items)` | `onOverflowChange` prop（`@overflow-change`） |
| `ref` | `defineExpose({el, refresh})` |
| `xstyle` / attrs | `xstyle` → 普通 CSS 对象；其余透传 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| 溢出测量算法 | **TEMP-PENDING sharedResizeObserver** | 官方用共享 ResizeObserver + 隐藏测量容器精确计算（含指示器宽度、多行行高）。Vue 版在 `onMounted` 用最小 ResizeObserver 按子项宽度求和判断；`maxRows` 的多行行高（`rowHeight`）未测量、`behavior='observeParent'` 仅近似（CSS 类已镜像）。 |
| `onOverflowChange` 触发 | 未覆盖 | Vue 版暂未在测量变化后 emit（避免与测量循环竞态）；API 保留，后续补齐。 |
| 动态 `inlineSizes`（floor/preferred 宽度） | 未覆盖 | 官方用测量结果写入 flex-basis；Vue 版靠 `overflow:hidden` + 截断子项。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/OverflowList   # 3 passed
node scripts/parity/parity-dom.mjs OverflowList                           # ✅ 8 / ❌ 0
node scripts/parity/parity-css.mjs OverflowList                           # keys 19 · ✅ 16 · ⚠️ 3 · ❌ 0
```

## 一致性

# OverflowList 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/OverflowList/`
  `OverflowList.tsx`（~470 行）+ `OverflowList.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/OverflowList/`
- 结论：DOM ✅（8 fixtures）/ 样式 ✅（19 style keys，0 ❌ / 3 ⚠️）/ 行为 ⚠️（测量为最小实现）
- 覆盖：默认、gap 0/1、collapseFrom=start、minVisibleItems、maxVisibleItems、
  maxRows=2、behavior=observeParent（SSR 下两个容器都渲染全部子项）。
- 已登记偏差：
1. **TEMP-PENDING（G5：sharedResizeObserver）**
     精确计算（含指示器宽度、多行行高）；Vue 版最小实现按子项宽度求和 + 容器宽度判断。
  2. `onOverflowChange` 未在测量变化后 emit（API 保留）。
  3. 动态 `inlineSizes`（floor/preferred 宽度、`maxRows` 行高）未实现 → ⚠️。
  4. `maxRows` 的 `max-height` 变量由运行时写入，当前未计算。
- 未覆盖/后续：精确溢出测量、多行行高、observeParent 的观察目标语义、
  `onOverflowChange` 上报；在共享 ResizeObserver 工具落地后补齐。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。