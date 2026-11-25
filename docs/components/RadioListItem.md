# Radio List Item

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Radio · 官方源码 `RadioList`（1003 行）

Individual radio item with label, description, and content slots. Under a coarse pointer an enabled option’s target grows toward 44 px through an invisible hit area. It never shrinks below the row and stops at half the gap to a closer neighbour; the row keeps its size. That hit area is the row’s `::after`, so decorate a row with a child.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `ReactNode` | ✅ | `` | Primary label for the radio item. Rich labels may contain links or buttons, which keep their own behavior without selecting the item. The label text names the radio; use aria-label only when that text is absent, or retain every visible label word in the override. |
| `aria-label` | `string` |  | `` | Plain-text accessible name for the radio, applied to the control rather than the row. It overrides the name derived from the label. Use it when a rich label has no visible text; otherwise retain every visible label word. |
| `value` | `string` | ✅ | `` | Value of this radio item. |
| `description` | `ReactNode` |  | `` | Secondary content displayed below the label. Links and buttons keep their own click behaviour — the row only delegates clicks from its non-interactive surface to the radio. |
| `align` | `'center' \| 'start' \| 'first-line'` |  | `'center'` | Vertical alignment of the start and end content against the label, passed through to Item unchanged. `first-line` keeps a small mark (a radio) level with the first line of a wrapped label. See Item.align. |
| `isDisabled` | `boolean` |  | `false` | Whether this individual radio item is disabled. |
| `startContent` | `ReactNode` |  | `` | Content to render before the radio circle. |
| `endContent` | `ReactNode` |  | `` | Content to render after the label. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# RadioListItem 一致性报告

- 官方来源：`packages/core/src/RadioList/RadioListItem.tsx`（440 行）+ `RadioListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/RadioList/RadioListItem.vue`（`index.ts` 公开导出）
- 结论：**DOM ✅（组内未 fixtures，用官方 SSR 上下文对比 + 官方 SSR 逐层对照）/
  样式 ✅（随 RadioList 目录，0 ❌）/ 行为 ✅（`RadioList.test.ts` 中 7 条 RadioListItem 用例，文件共 23 例）**
- 覆盖：`RadioList.test.ts` 中 7 条 RadioListItem 用例；无独立 fixtures（原因见下）
- 验收命令与结果：
  - `node_modules/.bin/vitest run packages/core/src/components/RadioList` → **23 passed**
  - `node scripts/parity/parity-dom.mjs RadioListItem` → 无 fixtures（命令提示未找到组件，
    其它组件照常校验；原因见下）
  - `node scripts/parity/parity-dom.mjs RadioList` → **fixtures 16/16 ✅**
  - `node scripts/parity/parity-css.mjs RadioList` → **keys 12 · ✅ 12 · ❌ 0 · 多余属性 0**

## 改造：行布局改为组合 `Item`（技术债清理）

官方 `RadioListItem` **直接组合 `Item`**：`startContent = radio 圆圈（+ 可选
startContent）`、`label = <span id>{label}</span>`、`description = <span id>{desc}</span>`、
`interactiveRef = radioRef`（始终委托）、`themeProps('radio-list-item', {size, selected,
disabled})` 落在行根。Vue 版现改为同样的组合，删除内联复刻的行 DOM / `rootClass` /
`rootAttrs` / `rootStyle` / 行点击处理：

- 行布局（flex、密度 padding、start/content/end 槽、hover/press、焦点环）来自 `Item`；
  本目录只保留官方 `RadioListItem.tsx` 自己的 **组件级** 声明：`rowStyles.root`
  （中和 Item 的 padding/radius/背景）、圆圈 wrapper / input / indicatorSlot 样式
  （`RadioList.vue` 的 `<style>`，css parity 12/12 ✅）。
- 行点击委托改用 Item 的委托模式：radio 仍是行内唯一 tab stop，非交互区域点击由
  Item 代理到 radio（`dispatchEvent('click')` → 原生激活 → `change` → 上报组）。
- 行根属性：`themeProps('radio-list-item', {size, selected, disabled})` 的
  `data-size/data-selected/data-disabled` 作为 Item 的 attrs 透传；Item 负责
  `data-density/data-align`、`aria-disabled`、委托标记与 hover/press 类。

### `interactiveEl` 的 Vue 映射

官方 `interactiveRef` 是**稳定 RefObject**（对象在首渲染前就存在，元素挂载后才可用），
所以官方 SSR 首渲染即进入委托模式（`data-pressable-container` / `data-astryx-pressable`，
禁用行也有）。Vue `Item` 的 `interactiveEl` 只接受元素本身（`HTMLElement | null`）。
为了让 SSR/首渲染与官方一致、交互在挂载后立即可用，本组件传入一个稳定的「活元素句柄」
（Proxy，按需解析到挂载后的 `<input type="radio">`）。这是 Vue ↔ React 的 API 形态差异，
不是视觉/行为偏差。

## 为什么没有 fixtures

官方 `RadioListItem` 在 setup 里读取 `RadioListContext`，为 `null` 时抛
`RadioListItem must be used within an RadioList`。`parity-dom.mjs` 对每个 fixture 直接
`createElement(Official, props)`，无法注入 React context；因此官方侧无法单独渲染。
本次改造用同一套归一化器（`scripts/parity/normalize.mjs`）额外做了一次「官方 React SSR
vs Vue SSR」的上下文树对比（ignored：React/Vue `useId` 产物的 `name`/id 差异、
`disabledMessage` 的 Tooltip 占位）：

| 场景 | 结果 |
| --- | --- |
| selected + description + endContent | ✅ 结构/属性一致 |
| item disabled（原生 disabled + 行 aria-disabled） | ✅ |
| required + error status + startContent + aria-label | ✅ |
| size=sm / horizontal / 富标签 | ✅ |
| group disabled + disabledMessage | 除 Tooltip 占位（见偏差）外一致 |

## DOM 契约（与官方 SSR 逐层还原）

```html
<div class="astryx-item … astryx-radio-list-item" data-density="balanced" data-align="center"
     data-size="md" data-selected="selected" data-pressable-container="true" data-astryx-pressable>
  <span class="astryx-item__start">                            <!-- startContent -->
    <div data-astryx-press-box class="astryx-radio-list-item__wrapper">  <!-- 圆圈盒 -->
      <input type="radio" id name value style="--…:translate(-50%, -50%)" />
      <span aria-hidden="true" class="astryx-radio-indicator" data-size data-checked>…</span>
    </div>
    <!-- 可选 startContent -->
  </span>
  <span class="astryx-item__content">
    <span class="astryx-item__label"><span id="label-id">Email</span></span>
    <span id="desc-id" class="astryx-item__description …"><span id="desc-id-2">Description</span></span>
  </span>
  <span class="astryx-item__end">…</span>                       <!-- 可选 endContent -->
</div>
```

- 行根：`astryx-item astryx-radio-list-item`、`data-density=data-align/data-size`、
  `data-selected="selected"`、`data-disabled`、`data-pressable-container="true"`、
  `data-astryx-pressable`、`aria-disabled`；不渲染第二个 tab 停点（无 button/anchor）。
- radio：`type=radio` + 组 name + value + checked + `aria-labelledby`（可见标签）或
  `aria-label` 覆盖 + `aria-describedby`（描述 id → 组禁用原因）+ `aria-invalid`（组必填时）。
- indicator：`astryx-radio-indicator[data-size][data-checked][data-disabled]` + 选中时
  `astryx-radio-indicator` / `astryx-radio-indicator-dot`（由 `components/Indicator/RadioIndicator.vue` 渲染，
  类名与官方主题 target 一致）。
- 行点击委托给 radio（嵌套 button/a/input 不劫持）；组禁用 + disabledMessage 时用
  `aria-disabled` + `form=""` 保持可聚焦，单项禁用用原生 `disabled`。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `Item` 组合行布局 | **复用（无偏差）** | 官方直接组合 `Item`；行 DOM/委托交互/按压标记与官方 SSR 一致。 |
| `interactiveEl` 用「活元素句柄」（Proxy） | Vue API 映射 | 官方 `interactiveRef` 是 RefObject；Vue Item 接受元素。句柄保证首渲染即委托模式（SSR 与官方一致）。 |
| 禁用行吞掉委托的合成点击 | **已清（Item 守卫）** | Item 委托路径已补官方 `useClickableContainerProxy` 的 `disabled` 早退；RadioListItem 的「活元素句柄」不再带禁用短路，只按需解析元素。 |
| 无 parity fixtures | 工具限制 | 见上（官方 context 依赖）。以官方 SSR 上下文对比 + 挂载测试兜底。 |
| `Indicator` 接入 | **已清（复用 Indicator）** | RadioListItem 经 `useIndicator('radio')` 渲染 `components/Indicator/RadioIndicator.vue`；本目录不再内联指示器 DOM/样式（仅保留宿主 wrapper/槽样式，归 RadioList css 单元）。 |
| `RadioListContext` / `RadioListReasonContext` layer scoping | **依赖阻塞（Layer）** | 与 RadioList 同：普通注入；前置条件见 RadioList.md（Layer 提供 surface 级复位钩子 + `createLayerScopedContext` helper）。 |
| 触摸命中带（`useTouchHitArea`） | ✅ 已接线（2026-11-25） | 官方 `useTouchHitArea(!isDisabled)` 已移植（`composables/hitArea.ts` + `composables/useTouchHitArea.ts`）；行经 `useHitAreaWatch` 合并 Item 根元素测量，命中带样式在 `RadioList.vue`（`.astryx-radio-list-item--hit-area::after`）。insets 写到 Item 行根（已 `position: relative`）。见 `docs/parity/composables.md` §5。 |
| 禁用原因 Tooltip | **已清（真实 Tooltip）** | 由 RadioList 以 sibling Tooltip 实现；每个 radio 的 `aria-describedby` 已含 reason id（见 RadioList.md 的 `disabled-message` fixture）。 |
| 焦点环 `useIndicatorFocusRing` | **已清** | 新增 `composables/useIndicatorFocusRing.ts`：`:focus-visible` 时把共享焦点环 longhand 内联到指示器自身元素（形状由指示器决定）、失焦逐属性清空、禁用跳过。RadioListItem 在圆圈容器上接 `focusProps`，挂载测试覆盖。 |

## 未覆盖 / 后续

- 触摸命中带的真机触摸面积与 layer-scoped context 落地后的视觉/复位能力（实现/单测已就位）。
- 原生 radio 的方向键行为由浏览器提供（jsdom 不实现），未做模拟断言。
- 「活元素句柄」（Proxy）是 Vue API 形态差异（官方 `interactiveRef` 是稳定 RefObject），
  Item 不再需要禁用短路后仍保留按需解析语义。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。