# List Item

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Table & List / List · 官方源码 `List`（5726 行）

List item with label, description, start/end content slots, and interactive patterns.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `ReactNode` | ✅ | `` | Primary content. A plain string gets single-line truncation automatically; a ReactNode renders as given, so child components control their own text behavior. |
| `description` | `ReactNode` |  | `` | Secondary content below the label: a plain string shows on one line and the row cuts long text with an ellipsis, so for full text pass a node, for example description={<Text type="supporting">…</Text>}. A node controls its own wrapping and line clamp. |
| `startContent` | `ReactNode` |  | `` | Content rendered before the label area (e.g. icon, avatar). |
| `endContent` | `ReactNode` |  | `` | Content rendered after the label area (e.g. badge, chevron). |
| `onClick` | `(e: MouseEvent) => void` |  | `` | Click handler; enables the invisible button pattern. |
| `interactiveRef` | `RefObject<HTMLElement \| null>` |  | `` | Ref to a nested control (e.g. a checkbox in startContent) that owns the item's keyboard access and action. The row becomes an enlarged click/tap target that delegates surface clicks to it (useClickableContainer) and renders no invisible button/anchor, so the row adds no second tab stop (WCAG 4.1.2). Mutually exclusive with onClick/href; those are ignored when set. While the row is selected it writes aria-current on the control unless the control has its own; do not set the row's value on the control yourself. |
| `href` | `string` |  | `` | Link URL; enables the invisible anchor pattern. The destination follows the shared navigation rule described on the Link `href` prop. |
| `target` | `string` |  | `` | Link target attribute, only applicable when href is provided. target="_blank" automatically adds noopener noreferrer. |
| `rel` | `string` |  | `` | Link relationship tokens. noopener noreferrer are merged automatically for target="_blank". |
| `align` | `'center' \| 'start' \| 'first-line'` |  | `'center'` | Vertical alignment of the start and end content against the label, passed through to Item unchanged. `first-line` keeps a small mark (a status dot, an icon) level with the first line of a wrapped label. See Item.align. |
| `isDisabled` | `boolean` |  | `false` | Disabled state; interactive rows stay keyboard-reachable, expose aria-disabled, and cannot activate. |
| `isSelected` | `boolean` |  | `false` | Selected state; marks the item as the current one with aria-current="true" (a list item cannot carry aria-selected). On a row with onClick or href, the marker sits on the row's button or link, which takes focus; on a row with interactiveRef, on the control it delegates to. |
| `itemKey` | `string \| number` |  | `` | The row's item key, a string or a number from the data (the shape Table's idKey returns). It is the row's identity for the list's animated layout (List animatedLayout): with a handle, the list matches rows by it to animate inserts, removals and moves, and a row without one changes at once. In a reorderable List (List reorderable), it is the key the reorderable object's onReorder reports and isReorderable is asked about, and a row without one has no reorder handle and keeps its place. Separate from React's key. |
| `swipe` | `Swipe` |  | `` | Swipe actions for touch, made by createSwipe({leading?, trailing?, swipeBehavior?}) and passed to Item with this row's itemKey added: the verbs a sideways drag uncovers on each side, each `{id, label, icon?, onActivate({id, itemKey}), isDisabled?, variant?: ItemSwipeActionVariant, hasRemoval?}`, where `itemKey` is this row's. One definition at module scope serves every row. See Item.swipe; List clips its rows in the inline axis for them. A verb reachable only by swipe is unreachable by keyboard and by mouse, so give each entry a second home in the row. |
| `swipeActions` | `{leading?: ItemSwipeAction[]; trailing?: ItemSwipeAction[]}` |  | `` | Deprecated (DEP-0017): pass swipe={createSwipe({leading, trailing})} instead. Each entry is `{id?, label, icon?, onActivate, isDisabled?, variant?: 'neutral' \| 'accent' \| 'destructive', hasRemoval?}`. Passed through to Item unchanged; astryx upgrade rewrites static uses. |
| `swipeBehavior` | `'reveal' \| 'commit'` |  | `'reveal'` | Deprecated (DEP-0017): pass swipeBehavior in createSwipe's options instead. Passed through to Item unchanged; astryx upgrade rewrites static uses. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# ListItem 一致性报告

- 官方来源：`src/List/ListItem.tsx`（683 行）+ `src/Item/Item.tsx`（1156 行，已移植）+ `ListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/List/ListItem.vue`（<Item as="li"> 组合，官方结构）
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（独立渲染分支）
- 覆盖：fixtures 18 条（label/description/start/end/align×3/selected/disabled/href/target/rel/href-disabled/
  itemKey/class/id/numeric label）；单测 17 条（含组合/接缝/插槽/ref 用例）
- parity：`parity:dom List ListItem` 40 fixtures ✅ / 0 ❌（改造前 40 ✅ / 0 ❌，无回归）；
  `parity:css List` keys 38 · ✅32 · ⚠️6 · ❌0（改造前后一致）

## 与官方的组合关系（本轮改造）

Vue 版现在是官方结构的直接平移：

```
provideItemListRow(true)                       // 官方 ListItem L660
provideItemMarkerColumns(marker 或 null)        // 官方 L663-L667（仅 decimal 行）
provideItemTrailing(null)                      // 官方 L672（重排 handle 未移植）
provideItemLabelNeeded(false)                  // 官方 L674（重排 handle 未移植）
<Item as="li" marker startContent label description endContent
      onClick interactiveEl href target rel isDisabled isSelected align density
      class="astryx-list-item …" data-astryx-item-key xstyle swipe>
```

- marker：ListItem 按官方 `markerStyles` 构造 VNode（`astryx-list-item__marker*` 内部类）；
  Item 负责渲染与 `marker/content` 两格包裹（`ItemMarkerColumnsContext` 按 marker 身份匹配）。
- 行布局 / 交互 / ARIA / 根 `data-*` 全部来自 Item：不再有 ListItem 私有的行 flex、start/end 槽、
  label/description 排版、隐形 button/anchor、点击/指针委托、overlay/焦点环。
- 原 `List/item.css`（232 行 Item.tsx 布局子集）删除；ListItem 的 `<style>` 仅保留官方
  `ListItem.tsx` 的 `stylex.create` 声明（26 个 style key：marker / numberColumns / withCounter /
  edge / divider / task marker / reorder handle 等），parity:css 逐 key 对照。

## 已登记偏差

- 见 `docs/parity/List.md`（parity:css 的 6 ⚠️：`content` 引号 / 动态 `counter-reset` 的 ADR-4 归一化；
  reorderable / animatedLayout / task marker 未移植；触摸命中带已接线；Swipe 已接线，
  手势/动画曲线为最小等价，见 `docs/parity/Swipe.md`）。
- `interactiveEl`：官方 `interactiveRef: RefObject` → Vue `HTMLElement | null`（Vue 惯例，与 Item 一致）。
- `target`：官方类型 `'_blank' | '_self'`；Vue ListItem 对外保持宽松 `string`（不改对外 API），
  内部收窄后交给 Item。
- 官方 `swipe` 经 `swipeWithItemKey(swipe, itemKey)` 包装后交给 Item；Vue 版同样包装
  （Item 侧 `documented` 的 attach/桥接/层已接线）。`swipeActions` 已废弃但保留。
- delegation 表面点击：与官方一致用 `dispatchEvent(new MouseEvent('click'))` 代理（旧内置实现直接
  调用 `.click()`；本轮随 Item 复用对齐官方，单测相应改为监听 click 事件）。

## 未覆盖

- reorder handle（`ItemTrailingContext` / `ItemLabelNeededContext` 占位已就位）、
  布局动画（travelling / keepPresentation）；触摸命中带已接线（`useHitAreaWatch` +
  `astryx-list-item--hit-area::after`，见 composables §5）。
- Swipe 面板/桥接已接线；输入层复用 `composables/gestures` 的 `createPan`（含触控板
  连续滚动），settle 动画曲线为最小等价（见 `docs/parity/Swipe.md` 偏差 1）。
- `ListMarkerScope` 的 task checkbox marker、`hasMarkerGutter`（`ListContext` 公开子集未含）。

## L5 修复：编号 marker 的容器类（Wave 10）

- 现象：Markdown 有序列表行高 35px（官方 28px）；Chromium computed style 显示 Vue 的 number
  marker span 带 `margin-top: 7px`（= `(1em*leading - 6px)/2`，来自容器类
  `.astryx-list-item__marker`）。
- 根因：官方 `ListItem.tsx` 里编号 marker 用 `markerStyles.number`（**独立**于
  `markerStyles.container`，无 `marginTop`、`width:auto + min-width: --spacing-4`）；
  Vue 的 `renderMarker()` 把容器类 `astryx-list-item__marker` 与 number 类拼在同一个
  span 上，容器 margin 把行撑高。
- 修法：number marker 只输出 `astryx-list-item__marker-number` +
  `astryx-list-item__marker-number--<kind>`（与官方 markerStyles.number 同一形态；
  min-width 16px 已等价容器宽度，box-sizing 来自全局 reset，无视觉缺失）。
- 回归：`parity:dom List ListItem` 40/40 ✅；`parity:css List` 0 ❌；List/ListItem/Markdown
  单测 156 例全绿；Markdown L5 `list-ordered*` 从 800×72（❌）变 800×58（0.000%）。
  （ListItem 独立 fixtures 不含 marker，故此前 L2/L5 未暴露；Markdown 是首个覆盖编号行 L5 的消费者。）

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。