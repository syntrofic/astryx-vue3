# Button

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Action / Button · 官方源码 `Button`（1309 行）

Button triggers an action when clicked. Use it for form submissions, confirmations, navigation, or any interaction that needs a clear call to action.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label. Rendered as visible text by default; used as aria-label when isIconOnly is true. |
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'destructive'` |  | `'secondary'` | Visual style variant. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth for floating buttons (e.g. a FAB). `none` is the default flat button; `low`/`med`/`high` map to the shadow token scale. Ignored inside a ButtonGroup, where elevation is owned by the group. |
| `type` | `'button' \| 'submit' \| 'reset'` |  | `'button'` | HTML button type attribute. |
| `name` | `string` |  | `` | HTML name attribute for form submission. |
| `value` | `string \| number \| readonly string[]` |  | `` | HTML value attribute for form submission. |
| `form` | `string` |  | `` | Associates the button with a form element by ID. |
| `isLoading` | `boolean` |  | `false` | Shows a loading spinner and blocks re-activation while staying focusable (aria-busy + aria-disabled, not native disabled, so keyboard focus is never dropped mid-action). Announces "Loading" via a live region. |
| `isInterruptible` | `boolean` |  | `false` | Keep the button clickable while a clickAction is pending: the spinner and aria-busy still show, but the button is not disabled and the action is not deduped, so a re-click lands and interrupts the in-flight action with a fresh one. |
| `isDisabled` | `boolean` |  | `false` | Disables the button. Uses aria-disabled instead of native disabled so the button stays focusable. |
| `icon` | `ReactNode` |  | `` | Icon element rendered before the label text. An Astryx Icon with no explicit size defaults to sm for sm/md buttons and md for lg buttons. |
| `isIconOnly` | `boolean` |  | `false` | When true, renders as a square icon-only button with label as aria-label. Requires icon. Tip: for a dedicated icon-only button component, use IconButton from '@astryxdesign/core/IconButton' instead. |
| `width` | `SizeValue` |  | `` | Width of the button. Numbers are treated as pixels, strings are used as-is (e.g., '100%' for a full-width button). By default the button sizes to its content, never grows past its container, and truncates its label with an ellipsis when a row is too narrow, showing the full label in a tooltip on keyboard focus; icon-only buttons stay square. |
| `children` | `ReactNode` |  | `` | Optional override for visible text. When provided, displayed instead of label, but label is still required (it provides the accessible name). For most cases, just use label alone: <Button label="Save" />. |
| `endContent` | `ReactElement<IconProps> \| ReactElement<BadgeProps>` |  | `` | Trailing icon or badge rendered after the label. Ignored when isIconOnly is true. Color is inherited from the button variant. |
| `tooltip` | `string` |  | `` | Tooltip text shown on hover. |
| `onClick` | `(e: MouseEvent) => void` |  | `` | Standard click handler (passed through from ButtonHTMLAttributes). |
| `clickAction` | `(e: MouseEvent) => void \| Promise<void>` |  | `` | Async click handler. Shows loading state while the returned promise is pending. |
| `href` | `string` |  | `` | When provided, renders the button as a link element (<a> or custom link component). The destination follows the shared navigation rule described on the Link `href` prop. |
| `as` | `ComponentType` |  | `` | Custom link component to use when href is provided (e.g. Next.js Link). |
| `ref` | `Ref<HTMLButtonElement>` |  | `` | In link mode (with `href` and not disabled) the ref receives the link element, the anchor or the link component's element, although the type names `HTMLButtonElement`; otherwise it receives the button. |
| `target` | `string` |  | `` | HTML target attribute when rendered as a link (e.g. "_blank"). |
| `rel` | `string` |  | `` | HTML rel attribute when rendered as a link (e.g. "noopener noreferrer"). |

**关键词**：`button`、`btn`、`cta`、`submit`、`action`、`loading`、`primary`、`secondary`、`ghost`、`destructive`、`danger`

## Vue 用法

# Button

> 官方来源：`@astryxdesign/core@0.7.17` `src/Button/Button.tsx`（1247 行）、
> `src/Button/buttonHitArea.ts`、`src/Button/index.ts`、`src/Button/Button.doc.mjs`。
> Vue 实现：`packages/core/src/components/Button/`。契约：docs/02（ADR-1/3/4/5）。

Button 是全库最常用的动作组件。Vue 版**逐节点复刻官方 SSR DOM**（`parity:dom` 37/37 通过），
样式逐条取自官方 `stylex.create`（含 focus ring / hover / 按压 overlay / `data-astryx-press`
触摸按压层 / 触摸命中带），并用官方主题令牌 `var(--token)`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Button.vue` | 组件 SFC：模板 + `<script setup>` + `@layer astryx-base` 样式 |
| `ButtonRoot.ts` | 内部根形态开关（无 tooltip 单根 / 有 tooltip Fragment，等价官方 React Fragment） |
| `Button.types.ts` | `ButtonProps` / `ButtonVariantMap` / `ButtonVariant` / `ButtonSize` / `ButtonContent` |
| `Button.fixtures.ts` | `parity:dom` fixtures（37 条，覆盖全部枚举与条件分支 + tooltip 12 条） |
| `Button.test.ts` | vitest：SSR 结构 + 变体 + 禁用/loading + 链接 + 事件 + ref + tooltip 注入/浮层（28 cases） |
| `index.ts` | 导出集合（对应官方 `src/Button/index.ts`） |
| `README.md` | 本文件 |

## 官方 prop → Vue 用法对照

### 内容型 props（官方 ReactNode）→ 插槽

| 官方 prop | Vue 插槽 | 说明 |
| --- | --- | --- |
| `children` | **默认插槽** | 提供时替换 `label` 作为可见文本；`label` 仍是可访问名（自动 `aria-label`）。 |
| `label` | **默认插槽 fallback** | 未提供默认插槽时渲染 `label`。 |
| `icon` | **`icon` 插槽**（fallback：`icon` prop） | 图标前置于标签；`isIconOnly` 时唯一可见内容。两种形态都支持：插槽优先，prop 形态便于从 React 迁移与 parity fixtures。 |
| `endContent` | **`end-content` 插槽**（fallback：`endContent` prop） | 标签后的内容（Badge/图标/chevron）。`isIconOnly` 时忽略（保持正方形）。 |
| `tooltip`（string） | `tooltip` prop | 官方 `useTooltip` 的 context 层：SSR 输出 `aria-describedby`（指向悬空层 id）+ 惰性 `<template>` 哨兵，客户端挂载后 hover/focus 渲染真实提示表面。复用 `components/Tooltip` 的 **sibling 模式** + `components/Layer` 的 `useLayerId`（React 同形 id）；tooltip 与可访问名完全相同时按官方 `isTooltipName` 不输出 `aria-describedby`。 |
| `clickAction` | `clickAction` prop | 异步动作：pending 期间显示 loading（`aria-busy` + spinner），同 tick 双击去重；`isInterruptible` 时不去重、不写 `aria-disabled`。 |
| `onClick` | `onClick` prop 或 `@click` | 官方 `props.onClick` 在 `clickAction` 之前执行；被禁用拦截时不调用。 |

### 其余 props（同名同类型）

`type` / `name` / `value` / `form` / `variant` / `size` / `elevation` / `isDisabled` /
`isLoading` / `isInterruptible` / `isIconOnly` / `width` / `href` / `as` / `target` / `rel` /
`xstyle`；`class` / `style` / `aria-*` / `data-*` / 其余原生事件经 attrs 透传合并。

默认值：`variant='secondary'`、`size='md'`（组内取组尺寸）、`elevation='none'`、
`type='button'`、`isDisabled/isLoading/isInterruptible/isIconOnly=false`。

### 事件 / 受控

| 官方 | Vue |
| --- | --- |
| `onClick`（原生） | `@click`（不声明 emits，透传/内部包裹） |
| `clickAction`（异步动作） | `clickAction` prop，无额外事件 |

### ref 转发

官方 `ref` 指向根元素（`<button>` / `<a>`）。Vue 版 `defineExpose`：

```ts
const button = useTemplateRef('button');
button.value?.el;      // 根 DOM 元素
button.value?.focus(); // 聚焦
button.value?.blur();  // 失焦
```

## DOM / 主题契约（逐字符）

根元素：`<button type="button" class="astryx-button" data-variant data-size data-elevation>`
或（`href` 且非真正禁用时）`<a class="astryx-button" href target rel data-*>`。

| 输出 | 来源 | 说明 |
| --- | --- | --- |
| `.astryx-button` | `themeProps('button', {variant, size, elevation})` | 稳定契约类 |
| `data-variant` / `data-size` / `data-elevation` | 同上 | 组内按钮 `data-elevation` 强制为 `none`（elevation 由组拥有） |
| `data-astryx-pressable` | `usePressFeedback()` | 触摸按压模型标记（控制器写 `data-astryx-press="on"/"fading"`） |
| `data-astryx-edge-comp` | `variant==='ghost'` | 边缘补偿标记（容器 `:has()` 对齐用） |
| `aria-label` | 三条来源：icon-only、loading（非 icon-only）、children 与 label 不同 | 与官方 `needsAriaLabel` 一致 |
| `aria-busy` / `aria-disabled` | loading / buttonDisabled（禁用从不写原生 `disabled`） | busy-only 不夺焦点 |
| `role="status" aria-live="polite"` | 常驻 VisuallyHidden 播报区 | 初始 loading 时先挂载空区域、下一帧写入 `Loading` |
| 内部类 | `astryx-button--icon-only` / `--true-disabled` / `--link` / `--grouped` / `--group-horizontal|vertical` / `--pressable` / `--sized` / `__content` / `__label` / `__icon(--sm|md)` / `__end-content` / `__spinner` | 不承诺稳定；parity 归一化忽略 |

### 样式要点（与官方一致的机制）

- **focus ring**：`.astryx-button:focus-visible` 用 `--focus-outline-*` 令牌的 longhands，
  offset 走 `--button-focus-offset`（= `--focus-outline-offset`）；destructive 重染
  `outline-color: var(--color-error)`（官方组合顺序：ring 先、variant 后）。
- **hover / 按压 overlay**：`interactionOverlayStyles.backgroundImage` —— hover 渐变、
  `:active` 按压渐变（`(pointer: coarse)` 下让位给控制器）、`[data-astryx-press]` 走
  `--_press-paint-image`（`--astryx-press-alpha` 0→1，`@property` 注册为 `<number>` 以便插值）。
- **触摸按压 `::before` 层**：`rowPressLayerStyles.cell` —— 仅 `(pointer: coarse)` 且按压中
  出现：`isolation: isolate` + `::before`（`content:''`/absolute/inset 0/z-index -1/
  border-radius inherit/`--color-overlay-pressed`/opacity 1→0 释放动画，`--duration-exit`、
  `--ease-exit`，Reduce Motion 取 `min(--duration-exit, 200ms)`）。
- **触摸命中带**：`touchHitAreaStyles.layer` 画在内容包装层的 `::after`；
  insets（`--astryx-hit-inset-*`）由官方 `useTouchHitArea` 测量写入——**测量未移植**，
  当前恒为默认 0（无扩展命中区，见未覆盖）。
- **loading**：spinner overlay 绝对定位 + 内容 `color: transparent`；`delaySpinner`
  （`clickAction` pending / `isInterruptible`）时用延迟动画（`--duration-medium-min`）。
- **宽度**：官方 `dynamicStyles.width` 编译成「动态类 + 内联 CSS 变量」，
  Vue 版按 ADR-4 复刻为 `.astryx-button--sized { width: var(--astryx-button-width) }`
  + 内联 `--astryx-button-width`（parity:dom 的变量名归一化下与官方等价）。
- **组内连接样式**：`groupStyles.horizontal/vertical`（首/末成员圆角、组内分隔线）、
  实心变体分隔线颜色、forced-colors 下的 `ButtonText`/`CanvasText` 边框。

## 已登记偏差

| 位置 | 原因 | 影响 |
| --- | --- | --- |
| 截断标签 tooltip | `useCutTextOnKeyboardFocus` 的文本截断测量未移植（Tooltip/Layer **已移植**） | 标签被行宽截断时、键盘聚焦不再弹出「完整文本」提示；SSR 无输出，DOM/aria 不受影响 |
| tooltip 的客户端交互细节 | 复用 Tooltip 的简化实现（见 `docs/parity/Tooltip.md`：触摸 tap、按住 pin/播报、焦点门控为裁剪版） | 提示的 hover/focus 延迟、Escape/外部关闭与官方一致；触摸手势细节简化 |
| 插槽形式的 `icon`/`endContent` 与 `tooltip` 同名判定 | 官方 `addsNoName` 可静态识别 `<Icon label=…>`；Vue 插槽内容无法静态判定，按「会加名字」处理 | 仅「tooltip 与可访问名完全相等」这一分支：非 icon-only 且用插槽传装饰性 Icon 时，Vue 会多输出一个 `aria-describedby`（prop 形态的 Icon VNode 已正确识别） |
| `width` 动态样式 | ADR-4（官方 StyleX 动态类 + 内联变量） | parity:css 对 `width` 记 ⚠️（已批准模式）；DOM 与官方等价 |
| Icon 默认尺寸上下文 | Icon 子系统与 `IconDefaultSizeContext` **已移植**（`components/Icon`），Button 尚未接线 | 只提供外层尺寸盒（`iconBoxSizeStyles`），Icon 内部默认尺寸不受 Button 控制 |
| i18n | i18n 子系统**已移植**（`src/i18n`），Button 尚未接线 | 播报文案固定英文 fallback `"Loading"` |
| `useTransition`（`clickAction`） | Vue 无 React transition | 以 `isPending` ref + `await` 展开；pending 语义等价（含去重 ref guard） |
| ButtonGroup 的 `SizeProvider` | 官方独立 SizeContext | 组尺寸并入 `ButtonGroupContextValue.size`（公开类型加法；DOM 不变） |
| 静态组上下文 | 官方 context 每 render 更新 | 组 props 运行时变化不会传播给**已挂载**成员（常规用法为静态组；登记在 ButtonGroup.md） |

## 未覆盖 / 后续（GAP 编号见 docs/09）

- `useTouchHitArea` 的 JS 命中区测量（`--astryx-hit-inset-*`，手势/测量子系统未移植）。
- InputGroup 上下文（`InputGroup` **已移植**，Button 尚未读取上下文；`isDisabled` 合成恒只看 `isDisabled`/组禁用）。
- 按压跟踪分组（`useGroupPressTracking`）与 `PressGroupContext` 的组 tracker 绘制；
  组内按钮不出现 `--group-tracked` 修饰类。
- 截断标签 tooltip（`useCutTextOnKeyboardFocus` 的测量，见「已登记偏差」）。

## tooltip 的 SSR 注入形态（与官方逐字符一致）

官方 `Button.tsx:1235` 是 `{tooltip ? tooltipHook.renderTooltip(tooltip) : null}`，`useTooltip`
走 context 层；SSR 里层只输出惰性哨兵，所以服务端标记是「按钮 + 悬空
`aria-describedby` + `<template>`」：

```html
<button … aria-describedby="_R_0_">…</button><template></template>
```

Vue 版按同一形状接线：

- 复用 `components/Tooltip` 的 **sibling 模式**（不传默认插槽 → 只渲染层，不插入额外 DOM），
  触发器事件、hover 桥接、Escape/外部关闭由 Tooltip/Layer 子系统承担；
- 层 id 由 `components/Layer` 的 `useLayerId()` 生成并同时用于 `aria-describedby` 与层容器
  （`useLayerId` 把 Vue 的 `v-N` 映射为 React 同形 `_R_N_`；关闭态是悬空引用，L2 按文档
  顺序归一化后两侧一致）；
- `tooltip` 与可访问名（`isIconOnly` 时 = `label`；否则按 `aria-labelledby` / `aria-label` /
  icon·endContent 是否自带文本推导）**完全相同**时，按官方 `isTooltipName` 不输出
  `aria-describedby`，但哨兵仍然渲染；
- 调用方的 `aria-describedby` 会被组合成 `"<caller> <layer id>"`（官方顺序）；
- `tooltip=''` 镜像官方行为：`tooltip != null` 但 `{tooltip ? …}` 为假 → 只输出悬空
  `aria-describedby`、不渲染哨兵。

`ButtonRoot.ts` 是内部「根形态开关」：没有 tooltip 时返回单根 vnode（保住单根契约，
IconButton/ToggleButton/各 ClearButton 等包装组件不受影响），有 tooltip 时返回
`[元素, 层]` 的 Fragment（与官方 React Fragment 同构）。本次挂载一旦渲染过 tooltip 层
就**保持 Fragment 形态**（`stableRootShape`）：官方永远返回 Fragment，tooltip 增删只
增删兄弟哨兵、按钮 DOM 与焦点不重建；只有「挂载时无 tooltip、之后首次添加」会切换一次
根形态（官方为同形 Fragment，无此代价）。

## 示例

```vue
<script setup lang="ts">
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {ref} from 'vue';

const saving = ref(false);
async function save() {
  saving.value = true;
  try {
    await api.save();
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Button label="Click me" />
  <Button label="Primary" variant="primary" />
  <Button label="Delete" variant="destructive" end-content="⌫" />
  <Button label="Save" variant="primary" is-loading @click="save" />
  <Button label="Settings" variant="ghost" is-icon-only>
    <template #icon><Icon icon="gear" /></template>
  </Button>
  <Button label="Messages" end-content="3" />
  <Button label="Sign in" variant="primary" width="100%" />
  <Button label="Visit" href="https://example.com" target="_blank" rel="noopener noreferrer" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Button/Button.test.ts
node scripts/parity/parity-dom.mjs Button
node scripts/parity/parity-css.mjs Button
```

结果见 `docs/parity/Button.md`。

## 一致性

# Button 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Button/Button.tsx`（1247 行）
  + `buttonHitArea.ts` + `index.ts` + `Button.doc.mjs`
- Vue 实现：`packages/core/src/components/Button/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（偏差见下）
- 覆盖：fixtures 37 条：
  - variant：primary / secondary / ghost / destructive（4/4）
  - size：sm / md / lg（3/3）
  - elevation：none / low / med / high（4/4）
  - isIconOnly、isLoading、loading+icon-only、loading+interruptible、isDisabled
  - href（普通/primary/禁用回退 button）、type=submit（普通/禁用）
  - width（`100%` / `240` 数字）、icon/endContent（字符串 prop 形态）
  - children（与 label 不同 / 与 label 相同）
  - **tooltip（12 条）**：与名称不同 / 相同、icon-only 两态、icon 字符串、endContent、
    调用方 `aria-describedby` 组合、调用方 `aria-label`、link、disabled、loading、
    空字符串（官方 quirk）
- 自动化结果：
  - `parity:dom -- Button`：**fixtures 37/37 ✅**
  - `parity:css -- Button`：**keys 43 · ✅ 42 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/Button/Button.test.ts`：**28/28 ✅**
- 已登记偏差：
  1. **`width` 动态样式**：官方 `dynamicStyles.width` 编译为「动态类 + 内联 CSS 变量」
     （SSR：`style="--x-<hash>:240px"` + 原子类 `width:var(--x-<hash>)`）。Vue 版按 ADR-4
     复刻为 `.astryx-button--sized { width: var(--astryx-button-width) }` + 内联
     `--astryx-button-width`。parity:dom 归一化忽略变量名、只比较数量/值 → ✅；
     parity:css 对该动态 key 记 ⚠️「ADR-4 已批准模式」。
  2. **截断标签 tooltip**：官方 `useCutTextOnKeyboardFocus` 依赖文本截断测量（本仓库未移植，
     Tooltip/Layer **已移植**）。Vue 版接受 `tooltip` 但**不注入截断检测**：标签被行宽截断
     时键盘聚焦不再弹完整文本提示。SSR 无输出、DOM 与 aria 不受影响。
  3. **插槽形态 icon/endContent 的名称判定**：官方 `addsNoName` 可静态识别
     `<Icon label=…>`；Vue 插槽内容不可静态判定，按「会加名字」保守处理。仅影响
     「tooltip 与可访问名完全相等 → 是否输出 `aria-describedby`」这一分支，且只在
     非 icon-only + 插槽传装饰性 Icon 的组合下多输出一次 describedby。
     prop 形态的 Icon VNode（如 Banner 内置控件）已能正确识别（`AstryxIcon`）。
  4. **Icon 默认尺寸上下文**：官方 `IconDefaultSizeProvider` 来自 Icon 子系统；
     Vue 版只提供外层尺寸盒（`astryx-button__icon--sm|md` = `iconBoxSizeStyles`），
     Icon 组件内部默认尺寸不受 Button 控制。
  5. **InputGroup 上下文**：InputGroup 未移植；`isTrueDisabled` 只合成
     `isDisabled || 组禁用`（官方还有 `inputGroupState.isDisabled` / addon 样式）。
  6. **i18n**：官方 `useComponentTranslator` 未移植；loading 播报文案固定英文
     fallback `"Loading"`（数值与官方 en fallback 一致）。
  7. **`clickAction` 的 React transition**：Vue 以 `isPending` ref + `await` 展开；
     pending 的视觉/去重语义等价（ref guard、`isInterruptible` 去重豁免逐条保留）。
  8. **组按压跟踪**：`useGroupPressTracking` / `PressGroupContext` 未移植；
     组内按钮不出现 `astryx-button--group-tracked` 修饰类，组 tracker 不绘制。
  9. ~~`useTouchHitArea` 的 JS 测量~~ **已接线（W11-hitArea，2026-11-25）**：命中
     测量内核已移植为 `composables/hitArea.ts` + `composables/useTouchHitArea.ts`；
     Button 经 `useButtonHitAreaOptions()`（官方 `ButtonHitAreaContext`）+ 根元素
     `useHitAreaWatch` 接线，insets 写到根、由内容包装层的 `::after` 带读取。
     测试与 parity 数字见 `docs/parity/composables.md` §5。
- 未覆盖/后续：
  - 截断标签 tooltip（`useCutTextOnKeyboardFocus` 的文本测量，见偏差 2）；
  - Icon 默认尺寸上下文（依赖 W1-5 Icon 子系统）；
  - InputGroup（依赖表单波次）；
  - 组按压跟踪（`useGroupPressTracking`；组级 `layerBelowChildren` 命中带随该子系统）；
  - tooltip 的触摸/按住细节沿用 Tooltip 子系统的裁剪版（见 `docs/parity/Tooltip.md`）；
  - `href` 的 SafeLink 目的地校验沿用 `../Link` 的 `useLinkComponent`（与官方同源）。
- 样式范围说明：Button.vue 的 `@layer astryx-base` 同时内联了官方组合的共享样式模块
  声明（`focusOutlineStyles.focusVisible`、`interactionOverlayStyles.backgroundImage`、
  `rowPressLayerStyles.cell/cellOnImage`、`controlPressLayerStyles.control`、
  `touchHitAreaStyles.layer`）——Vue 无 StyleX 跨模块复用，`parity:css` 已把这些
  importedStyleModules 的声明识别为「可用属性」，不计为多余属性。
  Spinner 样式不再内联：`loading` 的 spinner 复用 `../Spinner` 组件
  （官方 Button 同样组合 Spinner，`<Spinner size="sm" shade="inherit" />`）。

## tooltip 的 SSR 注入（与官方逐字符一致）

官方 `Button.tsx:937-950, 1141-1161, 1232-1244`：`useTooltip({placement:'above', isEnabled: tooltip != null})`
→ `describedByProp`（与调用方 `aria-describedby` 组合）+ `renderTooltip`（context 层，SSR
只输出惰性哨兵）。Vue 版复用 `components/Tooltip` 的 sibling 模式 + `components/Layer`
的 `useLayerId`，把同一形状复刻出来。

| 分支 | 官方 React SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| `tooltip` ≠ 可访问名 | `aria-describedby="_R_0_"` + `<template></template>` | `aria-describedby="_R_0_"` + `<template></template>` | ✅ |
| `tooltip` = 可访问名（`isTooltipName`） | 无 `aria-describedby`，仍有哨兵 | 同 | ✅ |
| 调用方 `aria-describedby` | `"caller-hint _R_0_"`（调用方在前） | `"caller-hint _R_N_"` | ✅ |
| icon-only + tooltip | 可访问名 = `label`（`needsAriaLabel` 分支） | 同 | ✅ |
| `tooltip=''` | `aria-describedby` 悬空、**无**哨兵（官方 truthiness quirk） | 同 | ✅ |
| 无 `tooltip` | 无 describedby、无哨兵、单根 `<button>` | 同（`ButtonRoot` 保单根） | ✅ |

实现要点：

- 层 id 用 `useLayerId()`（`v-N` → `_R_N_`），同时写入 `aria-describedby` 与 Layer 的
  `id`，所以打开态 `document.getElementById(describedBy)` 能找到 `role="tooltip"` 表面
  （单测 locked）；关闭态是悬空引用，L2 的文档顺序归一化两侧一致。
- `ButtonRoot.ts` 是内部「根形态开关」：无 tooltip 返回单根 vnode（保留单根契约，
  IconButton/ToggleButton/ClearButton 等包装组件与既有测试不受影响），有 tooltip 返回
  `[元素, 层]` Fragment（官方 React Fragment 同构）。挂载后一旦渲染过 tooltip 层就保持
  Fragment 形态（`stableRootShape`），因此 tooltip 运行时增删只增删哨兵、按钮元素身份与
  焦点保留（与官方一致；单测锁定）。唯一形态切换点是「挂载时无 tooltip、之后首次添加」，
  官方此时已是 Fragment，Vue 侧会重建一次根元素（登记为已知微小差异）。
- `addsNoName` 的 Vue 等价判定：`icon`/`endContent` 为 VNode 或组件定义且类型是
  `AstryxIcon` 时看 `label` prop；插槽内容不可静态判定（偏差 3）。

验证证据：

```
parity:dom -- Button            fixtures 37/37 ✅（tooltip 12 条）
parity:dom -- IconButton        fixtures 11/11 ✅（tooltip 3 条）
parity:dom -- Banner            fixtures 28/28 ✅（含 is-dismissable / collapsible-* 3 条回归）
parity:dom -- TextInput         fixtures 35/35 ✅（clear-with-value：clear 按钮的 describedby+哨兵）
vitest run Button.test.ts       28/28 ✅（含 hover 后真实 hint 表面挂载、tooltip 增删保持按钮身份）
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。