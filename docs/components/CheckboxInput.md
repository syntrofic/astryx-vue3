# Checkbox Input

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Checkbox · 官方源码 `CheckboxInput`（761 行）

CheckboxInput toggles a single on/off value. Use it for settings like "Enable notifications", terms acceptance, or opt-in choices. For multiple checkboxes in a group, use CheckboxList instead.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `ref` | `React.Ref<HTMLInputElement>` |  | `` | Ref forwarded to the underlying <input> element. |
| `label` | `string` | ✅ | `` | Label text for the checkbox (always rendered for accessibility). |
| `isLabelHidden` | `boolean` |  | `false` | Whether to visually hide the label (still accessible to screen readers). |
| `description` | `string` |  | `` | Description text displayed below the label. |
| `value` | `boolean \| 'indeterminate'` | ✅ | `` | Whether the checkbox is checked, unchecked, or indeterminate. |
| `onChange` | `(checked: boolean, e: ChangeEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the checkbox state changes. |
| `changeAction` | `(checked: boolean, e: ChangeEvent<HTMLInputElement>) => void \| Promise<void>` |  | `` | Async action on change. Fires after onChange if not prevented. Shows loading spinner while pending. |
| `isLoading` | `boolean` |  | `false` | Whether the checkbox is in a loading state. Shows spinner and prevents interaction. |
| `isDisabled` | `boolean` |  | `false` | Whether the checkbox is disabled. |
| `htmlName` | `string` |  | `` | The HTML name attribute for the underlying checkbox input, useful for form submissions (submits "on" when checked). |
| `disabledMessage` | `string` |  | `` | Explains why the checkbox is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the checkbox focusable via aria-disabled (toggling stays blocked). Use this instead of wrapping a disabled CheckboxInput in Tooltip. Disabled controls swallow the hover events an external Tooltip needs. |
| `isReadOnly` | `boolean` |  | `false` | Whether the checkbox is read-only. Displays the current state at full opacity but prevents interaction. Unlike `isDisabled`, read-only checkboxes are not visually dimmed. |
| `isOptional` | `boolean` |  | `false` | Whether the field is optional. Mutually exclusive with isRequired. |
| `isRequired` | `boolean` |  | `false` | Whether the checkbox is required. Mutually exclusive with isOptional. |
| `size` | `'sm' \| 'md'` |  | `'md'` | The size of the checkbox. sm for compact layouts, md for default. Under a coarse pointer a labelled checkbox’s target grows toward 44 px through an invisible hit area. It never shrinks below the row and stops at half the gap to a closer neighbour; nothing changes size. |
| `onFocus` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the checkbox receives focus. |
| `onBlur` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Callback fired when the checkbox loses focus. |
| `labelIcon` | `ReactNode \| IconType` |  | `` | Semantic icon name or custom content displayed before the label text. See `astryx docs icons` for valid semantic names. |
| `status` | `{ type: 'error' \| 'warning' \| 'success', message: string }` |  | `` | Status indicator. Displays a colored message box below the checkbox and sets aria-invalid for errors. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |

**关键词**：`checkbox`、`check`、`toggle`、`tick`、`indeterminate`、`boolean`、`tristate`

## Vue 用法

# CheckboxInput（复选框）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/CheckboxInput/)
> `src/CheckboxInput/CheckboxInput.tsx`（722 行）、`CheckboxRowPressContext.ts`、`index.ts`、`CheckboxInput.doc.mjs`。
> 一致性报告：[docs/parity/CheckboxInput.md](../../../../../docs/parity/CheckboxInput.md)。

单个布尔（或不确定态）勾选控件，带标签/描述/状态消息/必填与可选标记。

## 文件

| 文件 | 内容 |
| --- | --- |
| `CheckboxInput.vue` | SFC：官方 SSR 同构 DOM + `@layer astryx-base` 样式（指示器 visual 复用 `components/Indicator`；标签复用 `FieldLabel`） |
| `CheckboxInput.types.ts` | `CheckboxInputProps` / `CheckboxInputSize` / `CheckboxInputValue` / `CheckboxInputStatus` 等 |
| `CheckboxInput.fixtures.ts` | parity:dom 输入，19 条 |
| `CheckboxInput.test.ts` | 26 用例：SSR / 变体 / indeterminate / 禁用只读守卫 / changeAction / v-model / indicatorScope 标记 / fine-pointer 按压漆（G29，4 例） |
| `index.ts` | 导出组件与类型（= 官方 `CheckboxInput/index.ts` 集合） |
| `README.md` | 本文件 |

## 默认值（与官方逐条一致）

`isLabelHidden=false`、`isLoading=false`、`isDisabled=false`、`isReadOnly=false`、
`isOptional=false`、`isRequired=false`、`size='md'`；`value` 官方必填（Vue 版省略时为非受控）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string` | `label` | 标签文本；`<label for>` 关联 input |
| `value: boolean \| 'indeterminate'` | `value`（+ `defaultValue`） | 受控；省略 `value` 时按非受控（Vue 增补） |
| `onChange(checked, e)` | `onChange` prop + `change` 事件 | `emit('change', checked, e)`；Vue 的 emit 会调用 vnode props 的 `onChange` |
| — | `update:value` 事件 | 支持 `v-model:value` |
| `isDisabled` / `isReadOnly` / `isRequired` / `isOptional` | 同名同类型 | 禁用用 `aria-disabled` + `form=""`（从不写原生 `disabled`） |
| `description` / `disabledMessage` / `status` / `width` / `size` / `htmlName` | 同名同类型 | `status.message` → 下方 `FieldStatus`（detached） |
| `onFocus` / `onBlur` | 同名 prop | 同时支持 attrs `@focus` / `@blur` |
| `changeAction(checked, e)` | 同名 | pending 期间 `aria-busy` + Spinner，阻塞重复激活 |
| `id` | `id` | 不传则 `useId()` |
| `labelIcon` | `labelIcon`（接受，未渲染） | 依赖 Icon 插槽解析（见 parity 文档） |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合并进根元素内联样式（ADR-5） |
| `className` / `style` | `className` / `style` | 官方同样落在根元素 |
| `ref` | 组件 `ref` → `el` | `defineExpose({el, focus, blur})`（官方 ref 转发到 `<input>`） |
| 其它原生 props / 事件 | attrs 透传 | **全部落在内部 `<input>`**（与官方 `...rest` 位置一致）；禁用时除 focus/blur 外的 `on*` 撤下 |

## DOM 契约

```html
<div class="astryx-checkbox-input" data-size="md">
  <div data-astryx-pressable>
    <div data-astryx-press-box>
      <input type="checkbox" id style="--…:translate(-50%, -50%)" />
      <!-- 由 components/Indicator 渲染（官方 useIndicator('checkbox')） -->
      <span aria-hidden="true" class="astryx-checkbox-indicator" data-size data-checked>…</span>
    </div>
    <div><label for class="astryx-field-label astryx-checkbox-label">Accept terms</label></div>
  </div>
  <!-- status.message → FieldStatus[data-type][data-variant=detached] -->
</div>
```

- 不确定态是**客户端 DOM 属性**（`el.indeterminate`），官方不写 `aria-checked`；本组件同。
- 禁用：`aria-disabled="true"` + `form=""`、不输出 `name`、撤下 press 标记；input 仍可聚焦。
- 只读：`readonly` + `aria-readonly="true"`。
- 必填：`required` + `aria-required="true"`；`aria-invalid` = error→`"true"` / 必填无错→`"false"`。
- `width`：动态类 + 内联 `--astryx-checkbox-input-width`（镜像官方 StyleX 编译形态）。
- 指示器：默认 checkbox visual（方盒 chrome + 勾/横杠、`data-checked`/`data-disabled`、
  hover 染色）由 `components/Indicator` 提供；宿主只负责行内位置、焦点环与
  `data-astryx-indicator-scope` hover 通道。
- `aria-describedby` 顺序：调用方 → 描述 → 状态消息 → 禁用原因。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 替换时机 |
| --- | --- | --- |
| `FieldLabel` | 复用（无偏差） | 使用 `components/Field` 的公开 `FieldLabel`（标签/描述/必填可选/隐藏） |
| Indicator 接入（已落地） | **复用（无偏差）** | 官方 `useIndicator('checkbox')` → Vue 版同款；默认 visual/`data-*` 归 `components/Indicator`，loading Spinner 作为 children 传入 |
| `indicatorScope` hover 通道 | Vue 映射（客户端补标记） | 官方 marker 是 StyleX 类（SSR 归一化丢弃）；Vue 私有 data 属性写进 SSR 会让 parity:dom 全红，故挂载后补。见 parity 报告 |
| 触摸按压状态机 / 命中带 insets | ✅ 命中带已接线（2026-11-25）；✅ fine-pointer 按压漆已收口（2026-11-25，G29） | 触摸/coarse 主指针走 `composables/pressFeedback` 共享控制器（写 `data-astryx-press`）；fine 主指针由本组件行监听补写**同一属性**（按下 `on` / 释放 `fading` + 主题 exit 淡出，Reduce Motion 立即结束），漆为官方同一套 CSS 三层（`pressedAlpha` / `handDown` / `activeFill`+`image`）。**残余随 G1**：完整 `boxHold`（`pressClaim` / `selectionLock` / `browserClickWait` / `clickGuard`）未移植；`rowPressSurface`（CheckboxList 行拥有按压）由外层行负责。 |
| `disabledMessage` 的 Tooltip | ✅ 已接线（2026-11-25） | 复用 `components/Tooltip`：SSR/水合首帧 VisuallyHidden 承载 id，水合后 Tooltip 内容 span 承载；hover/focus 挂整行 |
| `labelIcon` 渲染 | 透传 FieldLabel（fixtures 未覆盖） | FieldLabel 的 Icon 解析面 |
| `content: ''` ⚠️ / `width` ⚠️ | 工具级 | 见 parity 文档（引号归一化 / ADR-4 动态值） |

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';

const accepted = ref(false);
const all = ref<'indeterminate' | boolean>('indeterminate');
</script>

<template>
  <CheckboxInput label="Accept terms" :value="accepted" @update:value="accepted = $event" />
  <CheckboxInput
    label="Select all"
    :value="all"
    description="Applies to every row below"
    @update:value="all = $event" />
  <CheckboxInput label="Required" :value="false" is-required />
  <CheckboxInput
    label="Managed"
    :value="false"
    is-disabled
    disabled-message="Managed by your administrator" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/CheckboxInput       # 19 passed
node scripts/parity/parity-dom.mjs CheckboxInput                              # fixtures 19/19 ✅
node scripts/parity/parity-css.mjs CheckboxInput                              # 0 ❌（2 ⚠️ 见文档）
```

## 一致性

# CheckboxInput 一致性报告

- 官方来源：`packages/core/src/CheckboxInput/CheckboxInput.tsx`（722 行）+ `CheckboxInput.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/CheckboxInput/`
- 结论：**DOM ✅ / 样式 ✅（0 ❌，3 ⚠️：2 处声明面占位 + `width` 动态值）/ 行为 ✅ / L5 交互态 ✅**
  （指示器已接入 `components/Indicator`；剩余缺口见下）
- 覆盖：fixtures 19 条；value（false/true/indeterminate）、size（md/sm）、isDisabled、
  isReadOnly、description、isLabelHidden、isOptional、isRequired、width（number/string）、
  htmlName、status（error/success）
- 验收命令与结果：
  - `node_modules/.bin/vitest run packages/core/src/components/CheckboxInput packages/core/src/components/CheckboxList` → **CheckboxInput 26 passed / CheckboxList 21 passed**
  - `node scripts/parity/parity-dom.mjs CheckboxInput` → **fixtures 19/19 ✅**
  - `node scripts/parity/parity-css.mjs CheckboxInput` → **keys 16 · ✅ 13 · ⚠️ 3 · ❌ 0 · 多余属性 0**（⚠️ 2 为声明面占位、1 为 `width` 动态值）
  - `node scripts/parity/parity-visual-states.mjs CheckboxInput` → **✅ 57 / ❌ 0 / ➖ 20（组件 1/1 通过；`active` 19/19、差异率 0.000%）**（w14 前为 ✅ 43 / ❌ 14 / ➖ 20）

## DOM 契约（与官方 SSR 逐字符对齐）

```html
<div class="astryx-checkbox-input" data-size="md">
  <div data-astryx-pressable>                         <!-- 行：ownsPress -->
    <div data-astryx-press-box>                       <!-- 复选框盒（!isDisabled） -->
      <input type="checkbox" id="…" style="--…:translate(-50%, -50%)" />
      <!-- 指示器由 components/Indicator 渲染（官方 useIndicator('checkbox')） -->
      <span aria-hidden="true" class="astryx-checkbox-indicator" data-size data-checked data-disabled>
        <svg viewBox="0 0 10 10" class="astryx-checkbox-indicator-check" data-size>…</svg>
        <span class="astryx-checkbox-indicator-dash" data-size></span>
      </span>
    </div>
    <div class="…"><label for="…" class="astryx-field-label astryx-checkbox-label">…</label></div>
  </div>
  <!-- status.message：FieldStatus（detached） -->
</div>
```

逐项要点：

- **原生 input 语义**：`type=checkbox`；选中 = 原生 `checked`；不确定态 = **客户端赋
  `el.indeterminate`**（官方同款：不写 `aria-checked`，避免与原生状态 desync）。
- **禁用**：`aria-disabled="true"` + `form=""`（脱离表单）+ `name` 不输出；**从不写原生
  `disabled`**，input 仍可聚焦、`onChange` 守卫拦下激活；禁用时行/盒的
  `data-astryx-pressable` / `data-astryx-press-box` 一并撤下。
- **只读**：`readOnly` + `aria-readonly="true"`，状态满不透明度。
- **必填/可选**：`required` + `aria-required="true"`；`aria-invalid` = error→`"true"`、
  必填无错→`"false"`（官方写法）；标签尾 ` ∙ Required` / ` ∙ Optional`。
- **aria 连线**：`for/id` 用 `useId()`；`aria-describedby` 顺序 = 调用方 → 描述 →
  状态消息 → 禁用原因（官方 `joinAriaIDs` 语义）。
- `data-*` 反射：根 `data-size`（themeProps('checkbox-input')）；indicator
  `data-size` / `data-checked` / `data-disabled`；label 稳定类 `astryx-checkbox-label`。
- **指示器接入（已落地）**：官方 `const CheckboxControl = useIndicator('checkbox')` 渲染
  `<CheckboxControl state size isDisabled>{isBusy ? <Spinner/> : null}</CheckboxControl>`；
  Vue 版逐条同款 —— 指示器 DOM/样式/hover 染色全部归 `components/Indicator`
  （CheckboxIndicator.vue），本目录不再内联 `.astryx-checkbox-indicator*` 标记与样式
  （删除 ~139 行样式 + ~26 行 DOM）。宿主保留：`__indicator-slot` 容器、焦点环
  （`useIndicatorFocusRing` 等价物）、按压层。
- 宽度：官方 `dynamicWidthStyles.width` 编译为「动态类 + 内联 `--x-width`」，Vue 版同形态
  （内联 `--astryx-checkbox-input-width`，归一化忽略变量名）。

## 已登记偏差

| 项 | 类型 | 原因 / 影响 |
| --- | --- | --- |
| `content: ''` vs 官方 `""`（indicatorPressOverlay） | 工具级 ⚠️ | parity-css 对官方值做引号归一化（`""`→`''`），但不归一化我们的原始声明文本；两侧语义完全相同（空 `content` 伪元素）。无视觉差异。 |
| `width` dynamic | 工具级 ⚠️（ADR-4 已批准模式） | 官方动态值 `width` 无法在源码层解析；我们用 `var(--astryx-checkbox-input-width, auto)` 镜像 StyleX 编译形态。 |
| `FieldLabel` | **复用（无偏差）** | 官方复用 `Field/FieldLabel.tsx`；Vue 版直接使用已落地的 `components/Field` 公开 `FieldLabel`（标签/描述/required 标记/隐藏全部由其承担，`FieldLabel` 自身 parity ✅）。 |
| `Indicator` 接入 | **复用（无偏差）** | 官方 `useIndicator('checkbox')` → Vue 版同款（默认解析到 `Indicator/CheckboxIndicator.vue`）。DOM/`data-*`/样式/hover 染色逐项一致（parity:dom 19/19）；`defineTheme({indicators})` 的替换能力随 Indicator 注册表接线，主题引擎补齐 `indicators` 字段后自动生效（见 Indicator parity 文档）。 |
| `indicatorScope` hover 通道 | Vue 映射（客户端补标记） | 官方宿主把 StyleX marker 类打在行上；Vue 版 marker 是私有 data 属性 `data-astryx-indicator-scope`，写进 SSR 会让 16 条 enabled fixtures 全部报「多一个属性」❌（已实测），因此挂载后客户端补标记：SSR DOM 与官方一致，hover 染色仍由 indicator 的 CSS 驱动。 |
| 触摸按压/命中带 | ✅ 命中带已接线（2026-11-25）；✅ fine-pointer 按压漆已收口（2026-11-25，G29） | 行经 `useHitAreaWatch`（官方 `useTouchHitArea(hasHitArea)`）+ `astryx-checkbox-input__row--hit-area::after` 带接线，insets 写到行根；触摸/coarse 主指针的 `data-astryx-press` 仍由 `composables/pressFeedback` 驱动。**G29 修法**：官方 `paintsFinePointerPress`（表面拥有 `data-astryx-press-box`）把 fine 主指针的鼠标按压也交给控制器写 `data-astryx-press`；Vue 共享控制器只覆盖 coarse 主指针，故本组件在行上对「fine 主指针 + 主键 + 最近 pressable 就是本行」补写同一属性（`on` → 释放 `fading` + 主题 exit 淡出，Reduce Motion 立即结束；`rowPressSurface` / 禁用 / 非主键 / 触摸不接管），漆仍由官方同一套 CSS 表达（`pressedAlpha` + `handDown` + `activeFill`/`image`）。**残余随 G1**：完整 `boxHold`（`pressClaim` 长按认领、`selectionLock`、`browserClickWait`、`clickGuard`、iOS 长按补 click）未移植。见 `docs/09-known-gaps.md` G29 / `docs/parity/composables.md` §5。 |
| `disabledMessage` 的 Tooltip | ✅ 已接线（2026-11-25） | 复用 `components/Tooltip`：SSR/水合首帧由 VisuallyHidden 承载原因 id（官方 `isHydrating` 分支），水合后由 Tooltip 内容 span 承载；hover/focus 挂整行（`focusTrigger='always'`）。单测覆盖打开态与 describedby；fixtures 未覆盖交互分支。 |
| `labelIcon` | 未覆盖 | 官方 `renderIconSlot(labelIcon)` 依赖 Icon 插槽解析；当前不渲染（fixtures 未覆盖，README 已注明）。 |
| `onChange` 双通道 | Vue 机制 | `emit('change', checked, e)` 会调用 vnode props 的 `onChange`（官方同名 prop），因此不再单独调用 `props.onChange`（否则触发两次）。 |

## 未覆盖 / 后续

- `disabledMessage` 的 Tooltip 行为（见上）；`labelIcon` 渲染（`labelIcon` 已透传给 FieldLabel，仅 Icon 解析面待补）。
- 触摸命中带已有 `composables/hitArea.test.ts` 的 jsdom 测量/竞争单测与 coarse 下
  `::after` 带；真机触摸面积与 WebKit 邻近点击未截图覆盖。
- 主题 `indicators` 替换的运行时验证（Vue 主题引擎尚未携带 `indicators` 字段，见 Indicator parity 文档；消费方已走注册表 seam）。
- fine-pointer 按压漆的**长按/选择锁/补 click** 语义（完整 `boxHold`）：jsdom 无法覆盖 iOS 长按文本选择与「Chromium 长按不发 click」路径，残余随 G1；`rowPressSurface`（CheckboxList 行拥有按压）的 fine 指针漆由外层行负责，本组件不代画。

## L5 交互态修复记录（G29，2026-11-25，w14-press）

| 项 | 内容 |
| --- | --- |
| 根因 | 官方 fine 指针按下时，press box 表面（拥有 `data-astryx-press-box` → `paintsFinePointerPress` 为真）的鼠标主键按压**由共享控制器写 `data-astryx-press`**；Vue 的 `composables/pressFeedback` 只在 coarse 主指针下写该属性，且本组件 CSS 缺官方三层漆的变量声明 → 按住时 indicator 上少一层 `linear-gradient(pressed)`。 |
| 修法 | `CheckboxInput.vue` 组件内最小实现（不改共享控制器、无新依赖）：行监听 `pointerdown`，在「fine 主指针 + `isPrimaryClick` + 最近 pressable 就是本行」时写 `data-astryx-press="on"`；window 捕获 `pointerup`/`pointercancel`/`dragstart`/可见性变化结束（`fading` + `--duration-exit` 淡出，Reduce Motion 立即移除）。CSS 补：`interactionOverlayStyles.pressedAlpha`（`--astryx-press-alpha` 强度 + 释放动画）、`indicatorPressPaintStyles.handDown`（把 `--_press-paint-image` 交给盒 `::after`、`:active` 纯色让位）、`activeFill`（控制器未绘制时 `:active` 纯色回退；coarse 丢弃）、`image`（`::after` 读 `--_press-paint-image`）。 |
| 前后数字 | `parity-visual-states CheckboxInput`：**✅ 43 / ❌ 14 / ➖ 20 → ✅ 57 / ❌ 0 / ➖ 20**；`active` 从 14 ❌ 变为 **19/19 ✅、差异率 0.000%**（修复前 0.135%–9.479%，maxΔ≈26 软差异）。 |
| 测试 | 新增 4 例：主键按下写 `on`/释放 `fading`、非主键不画、禁用与 `rowPressSurface` 不画、只读仍画（官方 `ownsPress` 含只读）。CheckboxInput 26 passed / CheckboxList 21 passed。 |
| 残余 | 完整 `boxHold`（`pressClaim` 长按认领、`selectionLock`、`browserClickWait`、`clickGuard`）随 G1；Switch / RadioList 同源表面未接线。 |

## 键盘行为对照结论

- 原生 checkbox：Space 切换（浏览器行为）；本组件不拦截键盘事件，`onClick`/键盘
  监听按官方顺序透传到 input（禁用时除 focus/blur 外的 `on*` 全部撤下）。
- `changeAction` pending 期间阻塞激活（官方 `isBusy` 守卫），并恢复原生 indeterminate。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。