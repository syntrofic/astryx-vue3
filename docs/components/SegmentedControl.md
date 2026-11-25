# Segmented Control

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Action / SegmentedControl · 官方源码 `SegmentedControl`（3031 行）

Container wrapper providing context (value, onChange, size, isDisabled) to SegmentedControlItem children.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | ✅ | `` | The currently selected value (controlled). |
| `onChange` | `(value: string) => void` | ✅ | `` | Callback fired when a segment is selected. |
| `label` | `string` | ✅ | `` | Accessible label for the radio group (used as aria-label, never rendered visually). |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant for the control. |
| `layout` | `'hug' \| 'fill'` |  | `'hug'` | Layout mode. hug (default) sizes segments to content, capped at the container width (segment labels truncate when it is too narrow); fill stretches them equally to fill the container. |
| `isDisabled` | `boolean` |  | `false` | Whether the entire control is disabled. The selected segment keeps the Tab stop, announced as disabled (aria-disabled), and nothing can be selected. |
| `disabledMessage` | `string` |  | `` | Explains why the control is disabled. Applies to the whole-group disabled state (isDisabled), not per segment. With isDisabled, shows a tooltip on hover/keyboard focus, and the reason describes each segment (selection stays blocked). Use this instead of wrapping a disabled SegmentedControl in Tooltip, so the reason is attached to the control itself. |
| `children` | `ReactNode` | ✅ | `` | SegmentedControlItem children. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`radio`、`tabs`、`toggle`、`toggle-group`、`pill`、`button-group`、`switch`、`segment`、`control`

## Vue 用法

# SegmentedControl / SegmentedControlItem（分段单选）

> 官方来源：`@astryxdesign/core@0.7.17` `src/SegmentedControl/`：`SegmentedControl.tsx`（520 行）、
> `SegmentedControlItem.tsx`（297 行）、`SegmentedControlContext.ts`（57 行）、
> `useSegmentedSelectionMotion.ts`（1689 行，**动画子集已移植**：几何测量 + 选择滑动）、
> `useSegmentedTouchTracking.ts`（447 行，未移植）、
> `SegmentedControl.doc.mjs` / `SegmentedControlItem.doc.mjs`。

`role="radiogroup"` 的单选分段控件：roving tabindex（单一 Tab stop）、方向键/Home/End、
selection-follows-focus、每段 `role="radio"` + `aria-checked`、选中 segment 保留 Tab stop。

**动画已接共享 motion 层（2026-11-25）**：选择滑动（lens 接管选中表面 → 滑到新段 →
逐像素交还）的几何测量从官方逐行搬运，动画曲线走共享 `motion/themeTiming`
（`readThemeTiming`/`easedProgress`）与 `motion/progress`（`mapProgress`/`mapRange`），
Reduce Motion 判定走 `themeReducesMotion`/`defaultPrefersReducedMotion`。触摸呈现
（press lift / 拖拽跟手 / release 提交）仍未移植。

## 文件

| 文件 | 内容 |
| --- | --- |
| `SegmentedControl.vue` | 容器：radiogroup、context、键盘/焦点、lens 伪元素 CSS |
| `SegmentedControlItem.vue` | 分段按钮：radio 语义、icon/label、按压/禁用/选中 |
| `SegmentedControlContext.ts` | context + `useSegmentedControlContext`（不在容器内抛错） |
| `useSegmentedSelectionMotion.ts` | 官方同名文件的动画子集：lens 几何测量/表面绘制 + 选择滑动（共享 motion 曲线；本地 rAF 采样，见偏差） |
| `useListFocus.ts` | 官方 `src/hooks/useListFocus.ts` 的**目录内按需移植**（TEMP-PENDING 迁移到 composables） |
| `aria.ts` | 官方 `joinAriaIDs` 的本地副本（TEMP-PENDING 迁移到 utils） |
| `segmented-extra.css` | focusOutline / interactionOverlay / touchHitArea 共享声明 |
| `SegmentedControl.fixtures.ts` | parity:dom 输入 9 条（子元素用原生按钮 schema） |
| `SegmentedControl.test.ts` / `useSegmentedSelectionMotion.test.ts` | 12 + 4 用例（滑动接线/接续/Reduce Motion/无新段不滑动） |

## API 映射

| 官方 | Vue |
| --- | --- |
| `value` + `onChange` | `value` + `onChange(value)`；另发 `update:value`（支持 `v-model:value`） |
| `label` | 同名（aria-label，不参与视觉） |
| `size` / `layout` / `isDisabled` / `disabledMessage` | 同名；size 缺省 'md'（SizeContext 未移植） |
| `children` | 默认插槽 |
| SegmentedControlItem `value` / `label` / `isLabelHidden` / `icon` / `isDisabled` / `onClick` | 同名；icon 另支持 `#icon` 插槽 |
| `xstyle` / 原生 attrs | 透传 |

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| `role="radiogroup"` + `aria-label`、`aria-disabled` | ✅ 一致 |
| 单一 Tab stop：选中 segment（含组禁用时）→ 否则第一个非自身禁用的 → 否则第一个 | ✅ `tabStopOrder` |
| ArrowLeft/ArrowRight 横向导航、wrap、跳过 `aria-disabled` | ✅（RTL 感知） |
| Home / End 首尾 | ✅ |
| selection-follows-focus：组内焦点移动即选中；从组外 Tab 进入不选中 | ✅ |
| 每段 `role="radio"` + `aria-checked="true|false"` + `data-value` | ✅ |
| 选中 tabindex=0、其余 -1；`data-astryx-segment-disabled` 标记自身禁用 | ✅ |
| consumer onClick 先执行、`preventDefault()` 可阻止选中；禁用段不调用 | ✅ |
| consumer 的 onClick/onKeyDown/onFocus/onBlur 组合 | ✅（keydown/focusin/focusout 手动组合，避免 attrs+hander 双触发） |

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **触摸呈现（`useSegmentedTouchTracking` 447 行）未移植** | press 的 lens lift（`liftGrowth`/`lift` spring）、拖拽跟手（`dragOvershoot`）、release 提交与 `--touch` 修饰类未接线；粗指针下值变更走主题 transition 曲线，而不是 UIKit `selectionSpring`。值变更滑动（细指针路径）本身已实现。 |
| **lens 动画的驱动方式** | 共享 animator 尚无伪元素通道（`motion/README.md` §5.1），且禁止给 lens 追加 `translate/scale` 声明（会破坏 parity:css 声明面）。因此用共享曲线 + 本地 rAF 采样，把同一几何写成 lens 的 `left/top/width/height` 变量：与官方 `placeLayer(box)` + 伪元素 `translate/scale`（transform-origin 50%）逐像素等价；代价是每帧一次 lens 布局，而非合成器播放。 |
| **Reduce Motion 的 `::after` 交叉淡化未移植** | 官方触摸释放时用 `::after` 播放旧表面淡出；本实现 Reduce Motion 下与官方**细指针**路径一致：不接管表面，交给段自身 transition。 |
| **useKeyboardHint 未移植** | 键盘导航提示浮层缺失（SSR 无 DOM 差异；保留了 context Layer 的 `<template>` 哨兵）。 |
| **disabledMessage 的 Tooltip 未接通** | `disabledMessage` 接受但不展示 tooltip、`aria-describedby` 只透传调用方值。 |
| **useSize / SizeContext 未移植** | size 缺省恒 'md'，不向子组件级联。 |
| **useTouchPresentation 未移植** | 恒桌面呈现（CSS transition 正常，无触屏脚本动画）。 |
| `useListFocus` 目录内副本 | TEMP-PENDING：`composables/useListFocus.ts` 落地后删除本目录副本。 |
| 焦点事件 | 官方 React onFocus（冒泡）→ Vue 用 `focusin/focusout` 等价实现。 |

## 示例

```vue
<SegmentedControl v-model:value="view" label="View mode" size="sm" layout="fill">
  <SegmentedControlItem value="grid" label="Grid" icon="grid" />
  <SegmentedControlItem value="list" label="List" />
  <SegmentedControlItem value="table" label="Table" is-disabled />
</SegmentedControl>
```

## 验收

```
vitest: 18 用例 ✅（SegmentedControl 12 + Item 2 + 选择滑动 4）
parity:css SegmentedControl ✅（keys 21 · ✅20 · ⚠️1 content 引号）
parity:dom SegmentedControl ✅9/9；SegmentedControlItem n/a（官方组件在容器外 throw，harness 无法承载上下文）
```

## 一致性

# SegmentedControl / SegmentedControlItem 一致性报告

- 官方来源：`src/SegmentedControl/SegmentedControl.tsx`（520 行）、`SegmentedControlItem.tsx`（297 行）、
  `SegmentedControlContext.ts`、`useSegmentedSelectionMotion.ts`（1689 行，**动画子集已移植**）、
  `useSegmentedTouchTracking.ts`（447 行，未移植）
- Vue 实现：`packages/core/src/components/SegmentedControl/`
- 结论：DOM ✅ / 样式 ✅（1 ⚠️）/ 行为 ✅（键盘 + 选中 + ARIA）；选择滑动动画已覆盖
  （细指针值变更路径；触摸呈现未覆盖）
- **动画已接共享 motion 层（2026-11-25）**：lens 几何测量逐行搬运官方
  `useSegmentedSelectionMotion`，动画曲线走共享 `motion/themeTiming`
  （`readThemeTiming`/`easedProgress`）与 `motion/progress`
  （`mapProgress`/`mapRange`）；Reduce Motion 判定走
  `themeReducesMotion`/`defaultPrefersReducedMotion`（与共享 animator 同一判定）。
  共享 animator 尚无伪元素通道，故由本地 rAF 采样同一曲线写 lens 的
  `left/top/width/height`（与官方伪元素 `translate/scale` 逐像素等价，非合成器播放）。
- 覆盖：fixtures 9 条（value/label/size×3/layout×2/isDisabled/aria-describedby/class）
- 已登记偏差：
  - `content` 值 ⚠️（lens 伪元素 `content: ""` 引号归一化差异）。
  - `useListFocus` 在组件目录内移植（G15 代码复用债；行为与官方等价）。
  - `focusin/focusout` 替代 React onFocus/onBlur 冒泡语义。
- 未覆盖/后续：
  - `useSegmentedTouchTracking`（447 行）：触摸呈现的 press lift / 拖拽跟手 / release 提交 /
    `--touch` 修饰类 / UIKit spring 路径未移植；Reduce Motion 的 `::after` 交叉淡化未移植
    （当前 Reduce Motion 下不接管表面，与官方细指针路径一致）。值变更滑动（细指针）已实现，
    单测见 `useSegmentedSelectionMotion.test.ts`（4 例）。
  - `useKeyboardHint` 提示浮层、`disabledMessage` tooltip、`useSize`(SizeContext)、`useTouchPresentation` 未移植。
  - 段（SegmentedControlItem）的触摸命中带已接线（`useHitAreaWatch` +
    `astryx-segmented-control-item--hit-area::after`，见 `docs/parity/composables.md` §5）；
    `useSegmentedTouchTracking` 对 insets 的读取随触摸呈现子系统。
  - SegmentedControlItem 无独立 parity:dom：官方组件在 SegmentedControl 外调用 `useSegmentedControlContext` 会 throw，
    harness 无法提供上下文（非实现缺陷）；组合 DOM 由单测与手工 SSR 对照（容器 + radio 语义一致）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。