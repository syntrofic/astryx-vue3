# Radio List

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Radio · 官方源码 `RadioList`（1003 行）

Radio group container with field integration for label, description, and status.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text for the radio group (always rendered for accessibility). |
| `value` | `string` | ✅ | `` | The currently selected value. |
| `onChange` | `(value: string) => void` | ✅ | `` | Callback fired when the selected value changes. |
| `children` | `ReactNode` | ✅ | `` | RadioListItem elements. |
| `isLabelHidden` | `boolean` |  | `false` | Whether to visually hide the label. |
| `description` | `string` |  | `` | Description text displayed below the label. |
| `orientation` | `'vertical' \| 'horizontal'` |  | `'vertical'` | Layout direction of the radio items. |
| `isDisabled` | `boolean` |  | `false` | Whether all radio items are disabled. |
| `htmlName` | `string` |  | `` | The HTML name attribute shared by the radio inputs, useful for form submissions. When omitted, a unique internal name still groups the radios. |
| `disabledMessage` | `string` |  | `` | Explains why the group is disabled. Applies to the whole-group disabled state (isDisabled), not per item. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the radios focusable via aria-disabled (selection stays blocked). Use this instead of wrapping a disabled RadioList in Tooltip. Disabled controls swallow the hover events an external Tooltip needs. |
| `isRequired` | `boolean` |  | `false` | Whether the radio group is required. |
| `isOptional` | `boolean` |  | `false` | Whether the field is optional (mutually exclusive with isRequired). |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Status indicator ({ type, message }). |
| `size` | `'sm' \| 'md'` |  | `'md'` | Size of the radio controls. |
| `labelTooltip` | `string` |  | `` | Tooltip text for an info icon next to the label. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`radiolist`、`radio`、`radiogroup`、`radiobutton`、`optionlist`、`singlechoice`、`choicelist`

## Vue 用法

# RadioList / RadioListItem（单选组）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/RadioList/)
> `src/RadioList/RadioList.tsx`（519 行）、`RadioListItem.tsx`（440 行）、`RadioListReasonContext.ts`、
> `index.ts`、`RadioList.doc.mjs` / `RadioListItem.doc.mjs`。
> 一致性报告：[docs/parity/RadioList.md](../../../../../docs/parity/RadioList.md) ·
> [docs/parity/RadioListItem.md](../../../../../docs/parity/RadioListItem.md)。

单选组：`RadioList` 提供 `Field` 等价外壳 + `role="radiogroup"`，`RadioListItem` 组合
`Item`（官方直接组合 Item）构成选项行。

## 文件

| 文件 | 内容 |
| --- | --- |
| `RadioList.vue` | 组：`Field` 外壳 + radiogroup + 键盘 Tab 修正 + `@layer astryx-base` 样式（radiogroup + RadioListItem 的组件级声明；指示器 visual 已移入 `components/Indicator`） |
| `RadioListItem.vue` | 项：组合 `Item` → `astryx-item astryx-radio-list-item` 行 + 原生 radio + indicator；行布局/委托交互不再内联 |
| `RadioListContext.ts` | `RadioListContext` / `RadioListReasonContext`（InjectionKey）+ provide/use 助手 |
| `RadioList.types.ts` | `RadioListProps` / `RadioListItemProps` / `RadioListSize` / `RadioListContextValue` 等 |
| `RadioList.fixtures.ts` | parity:dom 输入，14 条（组级；item 无 fixtures，见 parity 文档原因） |
| `RadioList.test.ts` | 21 用例：组结构 / 变体 / aria / 键盘 Tab 修正 / 行点击 / v-model / item（含 Item 组合结构、Indicator 渲染与 indicatorScope 标记断言） |
| `index.ts` / `README.md` | 导出集合与本文件 |

## 默认值（与官方逐条一致）

`isLabelHidden=false`、`orientation='vertical'`、`isDisabled=false`、`isRequired=false`、
`isOptional=false`、`size='md'`；`value` 官方必填（Vue 省略时非受控 `defaultValue=''`）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `RadioList.label` / `description` / `isLabelHidden` / `isDisabled` / `isRequired` / `isOptional` | 同名 | `required/optional` 标记与 `aria-*` 逐项对齐 |
| `value: string` / `onChange(value)` | `value`（+ `defaultValue`）/ `onChange` prop + `change` 事件 | `v-model:value` |
| `orientation` / `size` / `htmlName` | 同名 | `data-orientation` / `data-size`；`htmlName` 为组 name |
| `status` / `width` / `labelTooltip` | 同名 | `status.message` → `FieldStatus`（detached） |
| `containerXstyle` / `containerClassName` / `containerStyle` | 同名 | 字段容器（`xstyle` 接受普通 CSS 对象） |
| `controlXstyle` / `controlClassName` / `controlStyle` | 同名 | radiogroup 容器 |
| `ref` | `el` / `focus` / `blur` | 官方 ref 转发到 radiogroup 元素 |
| `RadioListItem.label` / `aria-label` / `value` / `description` / `isDisabled` / `startContent` / `endContent` / `align` | 同名（`ariaLabel`） | 字符串内容走 prop；富内容用默认 / `description` / `start-content` / `end-content` 插槽 |
| `xstyle` / `className` / `style` | 同名 | 组根 / 行根 |
| `ref`（item） | `el` | 行根元素 |

## DOM 契约

```html
<div class="astryx-field">
  <span id="label-id" class="astryx-field-label">Notification preference</span>
  <div role="radiogroup" aria-labelledby="label-id" class="astryx-radio-list"
       data-orientation="vertical" data-size="md">…</div>
</div>
```

- 组标签是 `<span>`（不是 `<label>`：`<label>` 只能命名单个控件）；`aria-labelledby` 指向它。
- `RadioListItem` 行根：`astryx-item astryx-radio-list-item`，
  `data-density/data-align/data-size/data-selected/data-disabled`、`data-pressable-container`、
  `aria-disabled`；radio 带组 name、value、checked、`aria-labelledby`（可见标签）/`aria-label`、
  `aria-describedby`、`aria-invalid`；indicator 为 `astryx-radio-indicator[data-size][data-checked]`
  + 选中时 `astryx-radio-indicator-dot`（由 `components/Indicator` 渲染，官方 `useIndicator('radio')`）。
- 行点击委托给 radio（行内唯一 tab stop）；方向键/空格由原生 radio 同 name 组提供。

## 键盘行为（结论）

官方**不用 roving tabindex**：依赖原生 radio 组的浏览器行为，只补两处 Tab 确定性修正
（无选中组的 forward/backward 入口归一；Tab 离开整组时临时撤下兄弟 radio 的 tabindex）。
Vue 版逐条移植（`@focusin` 对应 React 合成 `onFocus` 冒泡语义），细节见 parity 文档。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 替换时机 |
| --- | --- | --- |
| `Field` | 复用（无偏差） | 使用 `components/Field` 的公开 `Field`（标签/描述/状态/宽度） |
| Indicator 接入（已落地） | **复用（无偏差）** | 官方 `useIndicator('radio')` → Vue 版同款；默认 radio visual 与主题 `indicators` 定制面归 `components/Indicator` |
| `indicatorScope` hover 通道 | Vue 映射（客户端补标记） | 官方 marker 是 StyleX 类；Vue data 属性写进 SSR 会破坏 parity:dom，故挂载后补。见 parity 报告 |
| `Item` 行布局（RadioListItem） | **复用（无偏差）** | 官方直接组合 `Item`；Vue 版同样组合（行 DOM/委托交互与官方 SSR 一致）。`interactiveEl` 用稳定「活元素句柄」Proxy 以在首渲染即进入委托模式（Vue API 映射） |
| `RadioListContext` 的 Layer 边界重置 | **依赖阻塞（Layer）** | 当前为普通注入（默认 null）；前置条件：Layer 提供 surface 级复位钩子 + `composables/createLayerScopedContext`（见 parity 报告） |
| 禁用原因 Tooltip | **已清（真实 Tooltip）** | `components/Tooltip` sibling 模式（placement=above、focusTrigger=always）；reason id 同时连到组与每个 radio；fixtures `disabled-message` 覆盖 |
| 焦点环（`useIndicatorFocusRing`） | **已清** | 新增 `composables/useIndicatorFocusRing.ts`，RadioListItem 在圆圈容器接线（`:focus-visible` 时把共享焦点环内联到指示器自身元素） |
| 触摸命中带（`useTouchHitArea`） | **依赖阻塞（测量子系统）** | 官方粗指针 44px 命中带测量未移植；前置条件见 docs/parity/RadioListItem.md |
| collection 模式 | 核实不存在 | 官方 `RadioList` 无 collection 模式（与 `CheckboxList` 不同）；任务清单该条经官方源码核实无需实现 |
| `RadioListItem` 无 parity fixtures | 工具限制 | 官方组件脱离 context 抛错，harness 无法注入 React context；见 parity 文档 |

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';

const plan = ref('pro');
</script>

<template>
  <RadioList label="Plan" :value="plan" @update:value="plan = $event">
    <RadioListItem label="Free" value="free" description="Up to 3 projects" />
    <RadioListItem label="Pro" value="pro" description="Unlimited projects" />
    <RadioListItem label="Enterprise" value="ent" is-disabled />
  </RadioList>

  <RadioList label="Inline" orientation="horizontal" size="sm" :value="plan">
    <RadioListItem label="A" value="a" />
    <RadioListItem label="B" value="b" />
  </RadioList>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/RadioList   # 19 passed
node scripts/parity/parity-dom.mjs RadioList                          # fixtures 14/14 ✅
node scripts/parity/parity-css.mjs RadioList                          # keys 12 · ✅ 12 · 0 ❌
```

## 一致性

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。