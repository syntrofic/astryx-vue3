# Toggle Button

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Action / Button · 官方源码 `ToggleButton`（756 行）

A button that toggles between pressed and unpressed states. Thin wrapper over Button with controlled toggle pattern, icon swap, and font weight emphasis.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label for the button. Used as visible text, or as aria-label for icon-only buttons. |
| `isPressed` | `boolean` |  | `` | Whether the button is currently pressed. Ignored for a ToggleButtonGroup member with a value. |
| `onPressedChange` | `(isPressed: boolean, event: MouseEvent) => void` |  | `` | Called synchronously when pressed state should change. Receives the next state and the click event; call event.preventDefault() to skip pressedChangeAction. Without an Action, the callback produces no Action-pending feedback. Ignored for a ToggleButtonGroup member with a value. |
| `pressedChangeAction` | `(isPressed: boolean) => void \| Promise<void>` |  | `` | Action handler for API- or navigation-backed toggles, run in a transition after the synchronous onPressedChange callback unless that callback calls event.preventDefault(). Works without onPressedChange. Shows an optimistic pressed state and a spinner while pending, and remains interruptible by re-clicks. Omit it for callback-only toggles with no Action-pending feedback. Ignored for a ToggleButtonGroup member with a value. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Button size. Defaults to group size when inside a group. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth for floating (FAB-style) toggle buttons, mirroring Button. `none` is the default flat button; `low`/`med`/`high` map to the shadow token scale. Applies inside a ToggleButtonGroup as well — grouped children retain their own elevation. |
| `isDisabled` | `boolean` |  | `false` | Whether the button is disabled. |
| `isLoading` | `boolean` |  | `false` | Whether the button shows a loading spinner. |
| `icon` | `ReactNode` |  | `` | Icon element. When provided without children, button becomes icon-only with tooltip from label. |
| `isIconOnly` | `boolean` |  | `false` | When true, renders as a square icon-only button with `label` as the aria-label and an automatic tooltip from the label. |
| `pressedIcon` | `ReactNode` |  | `` | Icon shown when pressed. Falls back to icon if not provided. |
| `children` | `ReactNode` |  | `` | Visible content. If omitted with icon, button becomes icon-only. |
| `tooltip` | `string` |  | `` | Tooltip text shown on hover. |
| `value` | `string` |  | `` | Value identifier when used inside ToggleButtonGroup. Required in groups. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`toggle`、`togglebutton`、`pressed`、`toolbar`、`formatting`、`segmented`、`button-group`、`exclusive`、`multi-select`

## Vue 用法

# ToggleButton / ToggleButtonGroup

> 官方来源：`@astryxdesign/core@0.7.17` `src/ToggleButton/ToggleButton.tsx`（427 行）、
> `src/ToggleButton/ToggleButtonGroup.tsx`（311 行）、`src/ToggleButton/index.ts`、
> `ToggleButton.doc.mjs`、`ToggleButtonGroup.doc.mjs`。
> Vue 实现：`packages/core/src/components/ToggleButton/`。
>
> 布局说明：官方的 ToggleButtonGroup 源码与入口都在 `src/ToggleButton/` 目录
> （`src/ToggleButton/index.ts` 同时导出两个组件），Vue 版按契约 §1
> 「一个官方目录 = 一个 Vue 模块目录」同样放在本目录，`index.ts` 同时导出
> `ToggleButton` / `ToggleButtonGroup`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ToggleButton.vue` | 受控 toggle（包装 Button） |
| `ToggleButtonGroup.vue` | 组容器（single / multiple 选择） |
| `ToggleButton.types.ts` / `ToggleButtonGroup.types.ts` | 对应官方类型 |
| `ToggleButtonGroupContext.ts` | `ToggleButtonGroupContext` / `useToggleButtonGroup` |
| `ToggleButton.fixtures.ts` / `ToggleButtonGroup.fixtures.ts` | parity / 对照 fixtures |
| `ToggleButton.test.ts` / `ToggleButtonGroup.test.ts` | vitest（12 + 7 cases） |
| `index.ts` / `README.md` | 导出集合 / 本文件 |

## 官方 prop → Vue 用法对照（ToggleButton）

| 官方 prop | Vue |
| --- | --- |
| `children` | **默认插槽**（可见文本；`label` 仍是可访问名，自动 `aria-label`） |
| `label` | `label` prop（默认插槽 fallback） |
| `icon` | **`icon` 插槽**（fallback：`icon` prop） |
| `pressedIcon` | `pressedIcon` prop（按压时替换 `icon`；插槽形态见未覆盖） |
| `isPressed` | `isPressed` prop（组内成员由组控制，此 prop 被忽略） |
| `onPressedChange(isPressed, event)` | **`@pressed-change="(isPressed, event) => …"`** 事件（载荷与官方回调一致；prop 形态 `onPressedChange` 在 Vue 中即事件监听器，同义） |
| `pressedChangeAction(isPressed)` | `pressedChangeAction` prop（经 Button 的 `clickAction` 通道，pending 时 loading；组内成员忽略） |
| `size` / `elevation` / `isDisabled` / `isLoading` / `isIconOnly` / `tooltip` / `value` | 同名同类型（`size` 组内默认取组尺寸；`isDisabled = 组禁用 \|\| 自身禁用`） |
| `onClick` | `onClick` prop / `@click`（调用方 handler 先跑，再走 toggle；`preventDefault()` 取消 toggle） |
| `xstyle` | 普通 CSS 对象（Vue 版按压底色改用内部 data 属性 + CSS，不依赖 xstyle） |

### 事件 / 受控

- 独立模式：受控 `isPressed` + `@pressed-change`（或 `onPressedChange`）；
- 组模式：由 `ToggleButtonGroup` 的 `value` / `@change`（或 `v-model:value`）控制，
  成员的 `isPressed`/`onPressedChange` 被忽略（与官方一致）；
- 乐观状态：`pressedChangeAction` 执行期间先乐观切换，结算后交还受控值
  （官方 `useOptimistic` 的 Vue 近似）。

## 官方 prop → Vue 用法对照（ToggleButtonGroup）

| 官方 prop | Vue |
| --- | --- |
| `children`（ToggleButton 成员） | **默认插槽** |
| `label` / `orientation` / `size` / `isDisabled` | 同名同类型（`label` → `aria-label`；`size` 组内默认；`isDisabled` 传播到成员） |
| `type` | `'single'`（默认） / `'multiple'` |
| `value` | 同名 prop；另支持 `v-model:value`（`update:value`） |
| `onChange(value)` | **`@change="(value) => …"`**（single：`string \| null`；multiple：`string[]`） |
| `xstyle` | 普通 CSS 对象 |
| `class` / `style` / `aria-*` / `data-*` | attrs 透传合并 |

## DOM / 主题契约

ToggleButton 根元素（由 Button 产出）：

```html
<button type="button"
        class="astryx-button … astryx-toggle-button"
        data-variant="ghost" data-size="md" data-elevation="none"
        data-is-pressed="false" [data-grouped="grouped"]
        aria-pressed="false" aria-label="Bold" data-astryx-edge-comp data-astryx-pressable>
  <span class="astryx-button__content">
    <span class="astryx-button__label">
      <span class="astryx-toggle-button__label">
        <span class="astryx-toggle-button__visible">Bold</span>
        <span class="astryx-toggle-button__width-reservation" aria-hidden="true">Bold</span>
      </span>
    </span>
  </span>
  <span role="status" aria-live="polite" …></span>
</button>
```

- 稳定类：`.astryx-button`（Button 契约）+ `.astryx-toggle-button`
  （`themeProps('toggle-button', {isPressed, elevation, grouped})`）；
- `data-is-pressed` / `data-elevation` / `data-grouped`（`grouped` 仅在组内）；
- `aria-pressed` = 当前按压态（覆盖调用方同名属性，官方「组件自有状态优先」）；
- 按压底色：官方用 `xstyle` 在 variant 之后叠加 `--color-overlay-pressed`；
  Vue 版用 `.astryx-button.astryx-toggle-button[data-is-pressed='true']` 的双类特异性
  保证覆盖 `[data-variant='ghost']`（含 forced-colors 的 `Highlight`/`HighlightText`）；
- 字体加粗 + 宽度预留（隐藏的同文案 semibold span）逐条照抄官方，避免布局跳动；
- forced-colors 下 `forced-color-adjust: none` 保持 Highlight 底 + HighlightText 字。

ToggleButtonGroup 根元素：

```html
<div class="astryx-toggle-button-group [--vertical] [--tracking]"
     role="group" aria-label="View mode">…</div>
```

`themeProps('toggle-button-group')` 无 props（官方无 data-* 反射），CSS 仅
`display:inline-flex / flex-wrap / align-items / gap / max-width` 与
vertical / tracking 变体。

## 已登记偏差

| 位置 | 原因 | 影响 |
| --- | --- | --- |
| `useOptimistic` | Vue 无同名原语 | 本地 optimistic ref 近似：action 结算后交还受控值；错误/中断时与 React 的过渡语义可能有细微差别 |
| 按压底色实现 | 官方 StyleX `xstyle` last-wins | Vue 用 data 属性 + 更高特异性 CSS；视觉等价，类名属内部实现 |
| `onPressedChange` / `onChange` | ADR-5：非原生回调 → 事件 | 模板用 `@pressed-change` / `@change`；同名 prop 在 Vue 中即事件监听器，迁移 JSX/h() 写法仍可用 |
| 组 props 运行时变化 | ToggleButtonGroup 用 `reactive` 上下文 | 成员已挂载后组 `size`/`isDisabled` 的运行时变化：`selectedValues` / `tracksPress` 响应式，但 `size` / `isDisabled` 为 setup 快照（常规静态组无影响） |

## 未覆盖 / 后续（GAP 编号见 docs/09）

- 组按压跟踪（`useGroupPressTracking` / `useTouchPresentation` / `PressGroupContext`）：
  `tracksPress` 只驱动 `--tracking` 类，组级按压层与组触摸带未移植；
- `pressedIcon` 的插槽形态（当前仅 prop；插槽见 README 映射表）；
- Button 继承的缺口（tooltip ✅ 已接通 / Icon 默认尺寸 G11 / InputGroup G11 / 触摸命中区 G1）；
- ToggleButtonGroup 的自动 parity: `parity-dom` 只能把文本作为 React children 传入，
  无法构造官方 ToggleButton 子元素，因此组结构用「自定义对照脚本」验证（5/5，见 parity 文档）。

## 示例

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {ToggleButtonGroup} from '@syntrofic/core/ToggleButton';

const bold = ref(false);
const view = ref<string | null>('grid');
const tags = ref<string[]>(['a']);
</script>

<template>
  <!-- 独立受控 -->
  <ToggleButton label="Bold" :is-pressed="bold" @pressed-change="bold = !bold" />

  <!-- 异步动作（pending 时 loading） -->
  <ToggleButton
    label="Favorite"
    :is-pressed="bold"
    :pressed-change-action="async next => api.setFavorite(next)" />

  <!-- 组：single -->
  <ToggleButtonGroup label="View mode" :value="view" @change="view = $event">
    <ToggleButton label="List" value="list" icon="≡" />
    <ToggleButton label="Grid" value="grid" icon="⊞" />
  </ToggleButtonGroup>

  <!-- 组：multiple -->
  <ToggleButtonGroup label="Tags" type="multiple" :value="tags" @change="tags = $event">
    <ToggleButton label="A" value="a" />
    <ToggleButton label="B" value="b" />
  </ToggleButtonGroup>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/ToggleButton
node scripts/parity/parity-dom.mjs ToggleButton
node scripts/parity/parity-css.mjs ToggleButton
```

结果见 `docs/parity/ToggleButton.md` / `docs/parity/ToggleButtonGroup.md`。

## 一致性

# ToggleButton 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ToggleButton/ToggleButton.tsx`（427 行）
  + `index.ts` + `ToggleButton.doc.mjs`
- Vue 实现：`packages/core/src/components/ToggleButton/ToggleButton.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（乐观更新为 Vue 近似）**
- 覆盖：fixtures 9 条 —— unpressed / pressed / pressed+elevation-low / icon-only /
  disabled / disabled+pressed / loading / size-lg / children（插槽）。
- 自动化结果：
  - `parity:dom -- ToggleButton`：**fixtures 9/9 ✅**
  - `parity:css -- ToggleButton`：**keys 8 · ✅ 8 · ⚠️ 0 · ❌ 0 · 多余属性 0**
    （ToggleButton.tsx 的 pressedStyles.background / labelStyles.*，以及同目录
    ToggleButtonGroup.tsx 的 group/vertical/tracking —— 官方 spec 一并包含）
  - `vitest run packages/core/src/components/ToggleButton/ToggleButton.test.ts`：**12/12 ✅**
    （aria-pressed / data-is-pressed / pressedIcon / pressedChange 事件 /
    pressedChangeAction pending 乐观态 / 组内选中 / 组禁用传播）
- 已登记偏差：
  1. **`useOptimistic`**：Vue 无同名原语 → 本地 optimistic ref；action 结算后交还受控值。
     pending 期间 `data-is-pressed` 立即乐观切换，与官方一致；异常/中断路径可能与
     React transition 的提交/回滚时机略有差异。
  2. **按压底色**：官方 `xstyle={[isPressed ? pressedStyles.background : undefined]}` 在
     variant 之后 last-wins；Vue 用 `.astryx-button.astryx-toggle-button[data-is-pressed='true']`
     双类特异性覆盖 `[data-variant='ghost']`（含 forced-colors 的 Highlight/HighlightText）。
     视觉等价，类名属内部实现。
  3. **`onPressedChange` / `pressedChangeAction`**：ADR-5 —— 非原生回调以
     `pressedChange` 事件发出（载荷 `(isPressed, event)` 与官方签名一致）；
     `onPressedChange` 作为 prop 在 Vue 中即事件监听器，因此内部只 `emit` 一次
     （避免监听器被调用两次）。
- 未覆盖/后续：
  - 组按压跟踪（`PressGroupContext` / `useGroupPressTracking`）与组级触摸带；
  - `pressedIcon` 仅支持 prop 形态（插槽形态见 README 映射表）；
  - Tooltip（Button 透传）：✅ 已接通（`tooltip` 透传给 Button 的 Tooltip/Layer 接线）；
  - 官方 `useOptimistic` 在 Suspense 下的行为（Vue 无对应机制）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。