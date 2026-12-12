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
| `Button.test.ts` | vitest：SSR 结构 + 变体 + 禁用/loading + 链接 + 事件 + ref + tooltip 注入/浮层与重复描述检查 |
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
| `tooltip`（string） | `tooltip` prop | 通过 `useTooltip` 在悬停或键盘聚焦时显示提示。若提示重复按钮名称，服务端和客户端都只保留调用方自己的 `aria-describedby`。 |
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
- **触摸命中带**由内容包装层的 `::after` 读取 `useTouchHitArea` 测量的 `--astryx-hit-inset-*`。组组件可提供自己的命中带。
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
| tooltip 的客户端交互 | 共享 `useTooltip` 处理悬停、焦点、触摸、保持显示和关闭 | 移动端手势和读屏器播报仍需真机复核 |
| 插槽形式的 `icon`/`endContent` 与 `tooltip` 同名判定 | 官方 `addsNoName` 可静态识别 `<Icon label=…>`；Vue 插槽内容无法静态判定，按「会加名字」处理 | 仅「tooltip 与可访问名完全相等」这一分支：非 icon-only 且用插槽传装饰性 Icon 时，Vue 会多输出一个 `aria-describedby`（prop 形态的 Icon VNode 已正确识别） |
| `width` 动态样式 | ADR-4（官方 StyleX 动态类 + 内联变量） | parity:css 对 `width` 记 ⚠️（已批准模式）；DOM 与官方等价 |
| `useTransition`（`clickAction`） | Vue 无 React transition | 以 `isPending` ref + `await` 展开；pending 语义等价（含去重 ref guard） |

## 组和图标

- ButtonGroup 通过共享 SizeContext 提供尺寸。InputGroup 子按钮读取组禁用和边缘样式。
- 按压组的已登记成员由共享跟踪器绘制。在菜单触发器及层边界处重置跟踪上下文。
- 图标读取按钮提供的默认尺寸，加载播报使用当前语言。

## tooltip 的 SSR 注入

在 0.7.23 中，`tooltip="保存更改"` 会为名为“保存”的按钮补充描述。首次显示前的结构可简化为

```html
<button aria-describedby="shortcut save-description">保存</button>
<span id="save-description" hidden data-astryx-tooltip-description>保存更改</span>
<template></template>
```

本例中 `shortcut` 是调用方已有的描述 ID。首次展示后，浮层内的内容节点接替
`save-description`。浮层容器有独立 ID，关闭提示后仍保留描述内容。

提示与可访问名称相同时只保留调用方自己的描述。清除按钮和 Banner 的关闭按钮还会检查
名称是否已经包含提示文字。截断标签的键盘提示不会重复播报按钮名称。
不需要提示时请省略 `tooltip`。空字符串沿用上游的空值分支，可能留下没有目标的描述引用。

`ButtonRoot.ts` 是内部「根形态开关」：没有 tooltip 时返回单根 vnode（保住单根契约，
IconButton/ToggleButton/各 ClearButton 等包装组件不受影响），有 tooltip 时返回
`[元素, 层]` 的 Fragment（与官方 React Fragment 同构）。本次挂载一旦渲染过 tooltip 层
就**保持 Fragment 形态**（`stableRootShape`）：官方永远返回 Fragment，tooltip 增删只
增删兄弟节点，按钮 DOM 与焦点不重建。只有「挂载时无 tooltip、之后首次添加」会切换一次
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
export PATH=$REPO_ROOT/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Button/Button.test.ts
node scripts/parity/parity-dom.mjs Button
node scripts/parity/parity-css.mjs Button
```

结果见 `docs/parity/Button.md`。
