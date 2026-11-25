# RadioList 一致性报告

- 官方来源：`packages/core/src/RadioList/RadioList.tsx`（519 行）+ `RadioListItem.tsx`（440 行）+
  `RadioListReasonContext.ts` + `index.ts` + `RadioList.doc.mjs` / `RadioListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/RadioList/`（`RadioList.vue`、`RadioListItem.vue`、
  `RadioListContext.ts`）
- 结论：**DOM ✅（16/16）/ 样式 ✅（0 ❌、0 ⚠️）/ 行为 ✅**（layer-scoped context 为依赖阻塞）
  （`RadioListItem` 已组合 `Item`；指示器已接入 `components/Indicator`）
- 覆盖：fixtures **16** 条；vertical/horizontal、size（md/sm）、isDisabled、description、
  isLabelHidden、isRequired、isOptional、status error、width、htmlName、元素 schema 子节点、
  `labelTooltip`（真实 InfoTip）、`disabledMessage`（真实 Tooltip 连线）
- 验收命令与结果：
  - `node_modules/.bin/vitest run packages/core/src/components/RadioList` → **23 passed**
  - `node scripts/parity/parity-dom.mjs RadioList` → **fixtures 16/16 ✅**
  - `node scripts/parity/parity-css.mjs RadioList` → **keys 12 · ✅ 12 · ⚠️ 0 · ❌ 0 · 多余属性 0**

## DOM 契约（与官方 SSR 逐字符对齐）

```html
<div class="astryx-field …">
  <span id="label-id" class="astryx-field-label">Notification preference</span>
  <div role="radiogroup" aria-labelledby="label-id" class="astryx-radio-list"
       data-orientation="vertical" data-size="md">…</div>
  <!-- status.message：FieldStatus（detached） -->
</div>
```

- 根 `astryx-field`（Field 等价标记）；组标签为 `<span>`（组标签不能是 `<label>`），
  `aria-labelledby` 指向它；方向/尺寸反射为 `data-orientation` / `data-size`（themeProps('radio-list')）。
- `aria-describedby` 顺序 = 调用方 → 描述 → 状态消息；错误状态 → `aria-invalid`；
  必填 → `aria-required`；整组禁用 → `aria-disabled`。
- **指示器接入（已落地）**：官方 `const RadioControl = useIndicator('radio')` 渲染
  `<RadioControl state size isDisabled/>`；Vue 版逐条同款 —— radio 圆圈/实心点/
  `data-*`/hover 染色全归 `components/Indicator`（RadioIndicator.vue），
  `RadioList.vue` 删除 ~90 行内联 `.astryx-radio-indicator*` 样式，`RadioListItem.vue`
  删除内联指示器 DOM。宿主保留 `__wrapper` 按压层与 `__indicator-slot` 容器。
- 宽度：动态类 + 内联 `--astryx-radio-list-width`（镜像官方 StyleX 编译形态）。

## 键盘行为对照结论（重点）

官方**没有** roving tabindex 实现（也没有自绘方向键处理）：`RadioList` 依赖**原生
`input[type=radio]` 同 name 组**的浏览器行为——方向键移动选中项、空格选中、整组一个 tab stop。
官方只补了两处「Tab 导航确定性」修正，Vue 版逐条移植：

1. **无选中组的 Tab 入口**（`handleFocus`）：仅当 `value === ''` 且焦点从组外进入时，
   若浏览器落在末位 radio（Shift+Tab 的回退入口），保持末位；其它入口（首位/中间）
   归一到**首个可用 radio**（APG 默认）。组内移动（relatedTarget 在组内）不劫持。
   React 的 `onFocus` 是合成冒泡事件，Vue 版对应 `@focusin`（focus 不冒泡）。
2. **Tab 离开整组**（`handleKeyDown`）：在组内 radio 上按 Tab 时，把同 name 的其它
   radio 临时 `tabIndex = -1`，让 Tab 真正离开整组（规避 Chromium 把 Tab 移到组内
   checked radio 的行为），随后恢复原 `tabindex`（官方 `restoreTabIndexes`，含 blur 时恢复）。

单测覆盖：中间位聚焦 → 首项；Tab 按下 → 兄弟项 `tabindex=-1` → 恢复；
方向键/空格未拦截（交给原生 radio，jsdom 不实现原生方向键，故不做假断言）。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `Field` | **复用（无偏差）** | 官方复用 `Field`；Vue 版直接使用已落地的 `components/Field` 公开 `Field`（标签/描述/状态/宽度；Field parity ✅）。 |
| `Indicator` 接入 | **复用（无偏差）** | 官方 `useIndicator('radio')` → Vue 版同款（默认解析到 `Indicator/RadioIndicator.vue`）；DOM/`data-*`/样式/hover 染色一致（parity:dom 14/14、parity:css 12/12）。主题 `indicators` 替换能力随注册表接线（主题引擎补齐后生效）。 |
| `indicatorScope` hover 通道 | Vue 映射（客户端补标记） | 官方标记打在 Item 行根的 StyleX marker 类上；Vue 私有 data 属性写进 SSR 会与官方 DOM 差一个属性，故挂载后补（SSR 不受影响，hover 染色保留）。 |
| `Item`（RadioListItem 行布局） | **复用（无偏差）** | 官方 `RadioListItem` 直接组合 `Item`；Vue 版同样组合 Item（行 DOM/委托交互/按压标记与官方 SSR 一致，见 [RadioListItem.md](./RadioListItem.md)）。 |
| `RadioListContext` 的 layer scoping | **依赖阻塞（Layer）** | 官方 `createLayerScopedContext(..., 1, null)`（Layer 边界重置为 null）；当前为普通注入，默认 null。前置条件：Layer 提供 surface 级复位钩子（等价官方 `LayerContentBoundary`：在 Layer surface 内容处对注册过的 layer-scoped key 逐个 `provide(key, defaultValue)`），再新增 `composables/createLayerScopedContext` 并替换本目录两个 context 的注入。Layer.vue 不在本批写入范围。 |
| 禁用原因 Tooltip | **已清（真实 Tooltip）** | 组 `disabledMessage` 的 tooltip 已用 `components/Tooltip`（sibling 模式，`placement=above`、`focusTrigger=always`）实现；`aria-describedby` 的 reason id 由 `useLayerId()` 生成并同时连到组与每个 radio（官方 FR1/FR5）。fixtures `disabled-message` 已覆盖 SSR 连线（关闭态只输出惰性 marker）。 |

## 未覆盖 / 后续

- `RadioListItem` **没有 parity fixtures**：官方 `RadioListItem` 脱离 `RadioListContext`
  会抛 `RadioListItem must be used within an RadioList`，而 parity harness 无法在 fixture
  中提供 React context（slot schema 只能渲染元素，不能渲染组件）。其 DOM 与行为由
  `RadioList.test.ts` 的挂载用例覆盖（角色、name 共享、checked、aria 连线、行点击委托、
  禁用、description、endContent），并以官方源码逐条对照实现。
- Field / Layer 视觉与替换能力（见上）；`Item` 行布局与 `Indicator` 视觉均已复用。
- radio 焦点环：**已清**。新增 `composables/useIndicatorFocusRing.ts`（官方同语义：
  `:focus-visible` 时把共享焦点环 longhand 内联到指示器自身元素、失焦逐属性清空、禁用跳过），
  `RadioListItem` 在圆圈容器上接线并有挂载测试。（该 hook 由 RadioListItem 使用，故本条
  同时更新在 RadioListItem.md。）
- **collection 模式（核实结论）**：官方 `RadioList` **没有** collection 模式（与
  `CheckboxList` 的 `value: string[]` 不同：RadioList 的 `value` 是单个字符串，
  无数组 props / `defaultValue` 数组分支）。任务清单中的该条经官方源码逐条核实不存在，
  无需实现；`RadioListItemProps.value` 的注释已改为「必填」措辞。
