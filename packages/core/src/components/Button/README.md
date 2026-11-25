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
| tooltip 的客户端交互细节 | 复用 Tooltip 的简化实现（见 `docs/parity/Tooltip.md`：触摸 tap、按住 pin/播报、焦点门控为裁剪版） | 提示的 hover/focus 延迟、Escape/外部关闭与官方一致；触摸手势细节简化 |
| 插槽形式的 `icon`/`endContent` 与 `tooltip` 同名判定 | 官方 `addsNoName` 可静态识别 `<Icon label=…>`；Vue 插槽内容无法静态判定，按「会加名字」处理 | 仅「tooltip 与可访问名完全相等」这一分支：非 icon-only 且用插槽传装饰性 Icon 时，Vue 会多输出一个 `aria-describedby`（prop 形态的 Icon VNode 已正确识别） |
| `width` 动态样式 | ADR-4（官方 StyleX 动态类 + 内联变量） | parity:css 对 `width` 记 ⚠️（已批准模式）；DOM 与官方等价 |
| `useTransition`（`clickAction`） | Vue 无 React transition | 以 `isPending` ref + `await` 展开；pending 语义等价（含去重 ref guard） |

## 组和图标

- ButtonGroup 通过共享 SizeContext 提供尺寸。InputGroup 子按钮读取组禁用和边缘样式。
- 按压组的已登记成员由共享跟踪器绘制。在菜单触发器及层边界处重置跟踪上下文。
- 图标读取按钮提供的默认尺寸，加载播报使用当前语言。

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
