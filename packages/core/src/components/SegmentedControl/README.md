# SegmentedControl / SegmentedControlItem（分段单选）

> 官方来源：`@astryxdesign/core@0.7.17` `src/SegmentedControl/`：`SegmentedControl.tsx`（520 行）、
> `SegmentedControlItem.tsx`（297 行）、`SegmentedControlContext.ts`（57 行）、
> `useSegmentedSelectionMotion.ts`（1689 行，**动画子集已移植**：几何测量 + 选择滑动）、
> `useSegmentedTouchTracking.ts`（447 行，已接共享手势）、
> `SegmentedControl.doc.mjs` / `SegmentedControlItem.doc.mjs`。

`role="radiogroup"` 的单选分段控件：roving tabindex（单一 Tab stop）、方向键/Home/End、
selection-follows-focus、每段 `role="radio"` + `aria-checked`、选中 segment 保留 Tab stop。

**动画已接共享 motion 层（2026-11-25）**：选择滑动（lens 接管选中表面 → 滑到新段 →
逐像素交还）的几何测量从官方逐行搬运，动画曲线走共享 `motion/themeTiming`
（`readThemeTiming`/`easedProgress`）与 `motion/progress`（`mapProgress`/`mapRange`），
Reduce Motion 判定走 `themeReducesMotion`/`defaultPrefersReducedMotion`。触摸按压、拖拽和释放已接共享手势层。

## 文件

| 文件 | 内容 |
| --- | --- |
| `SegmentedControl.vue` | 容器：radiogroup、context、键盘/焦点、lens 伪元素 CSS |
| `SegmentedControlItem.vue` | 分段按钮：radio 语义、icon/label、按压/禁用/选中 |
| `SegmentedControlContext.ts` | context + `useSegmentedControlContext`（不在容器内抛错） |
| `useSegmentedSelectionMotion.ts` | 官方同名文件的动画子集：lens 几何测量/表面绘制 + 选择滑动（共享 motion 曲线；本地 rAF 采样，见偏差） |
| `../../composables/useListFocus.ts` | 共享列表键盘导航，当前分段提供自己的 Tab 停靠点顺序 |
| `aria.ts` | 官方 `joinAriaIDs` 的本地副本（TEMP-PENDING 迁移到 utils） |
| `segmented-extra.css` | focusOutline / interactionOverlay / touchHitArea 共享声明 |
| `SegmentedControl.fixtures.ts` | parity:dom 输入 9 条（子元素用原生按钮 schema） |
| `SegmentedControl.test.ts` / `useSegmentedSelectionMotion.test.ts` | 12 + 4 用例（滑动接线/接续/Reduce Motion/无新段不滑动） |

## API 映射

| 官方 | Vue |
| --- | --- |
| `value` + `onChange` | `value` + `onChange(value)`；另发 `update:value`（支持 `v-model:value`） |
| `label` | 同名（aria-label，不参与视觉） |
| `size` / `layout` / `isDisabled` / `disabledMessage` | 同名。尺寸继承 SizeContext，缺省为 `md`。 |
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
| **触摸呈现** | 使用共享 PressTracker、横向 Pan 和动作组命中。粗指针抬升、拖拽与回弹已接线。支持伪元素动画时，镜片以共享 spring 保持水平跟随速度；标题换色使用迟滞。 |
| **lens 动画的驱动方式** | rAF 写入 `left/top/width/height` 自定义属性。 |
| **Reduce Motion 释放** | 粗指针或触摸释放使用 `::after` 淡出旧表面。无伪元素动画时直接交还选中表面。 |
| **useKeyboardHint 未移植** | 键盘导航提示浮层缺失（SSR 无 DOM 差异；保留了 context Layer 的 `<template>` 哨兵）。 |
| 禁用原因 | 禁用时显示 Tooltip，并将其 ID 与调用方的 `aria-describedby` 合并。 |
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
