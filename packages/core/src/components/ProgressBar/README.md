# ProgressBar（进度条）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/ProgressBar/ProgressBar.tsx)
> `src/ProgressBar/ProgressBar.tsx`（989 行）+ `ProgressBarTouch.ts` + `ProgressBarMarkTooltip.tsx` + `index.ts`。
> 一致性报告：[docs/parity/ProgressBar.md](../../../../../docs/parity/ProgressBar.md)。

determinate / indeterminate 进度条 + 可选数值标签 + 轨道目标标记（marks）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ProgressBar.vue` | SFC + `<style>` |
| `ProgressBar.types.ts` | `ProgressBarVariantMap` / `ProgressBarVariant` / `ProgressBarMark` / `ProgressBarProps` |
| `ProgressBar.fixtures.ts` | 23 条 fixtures |
| `ProgressBar.test.ts` | 24 个用例（aria / 夹紧 / 不确定 / marks / 禁用 / 响应式 / 样式契约） |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `value?: number`（默认 0） | `value` | 非有限值 → 0；夹紧到 0..max |
| `max?: number`（默认 100） | `max` | 非有限值 → 0；max=0 时百分比 0 |
| `label: string`（必填） | `label` | 可见标签或 VisuallyHidden |
| `isLabelHidden?: boolean` | `isLabelHidden` | 官方否则分支用 VisuallyHidden（id 仍连 aria-labelledby） |
| `hasValueLabel?: boolean` | `hasValueLabel` | 确定模式显示百分比 |
| `formatValueLabel?` | `formatValueLabel` | 默认 `Math.round((value/max)*100)%` |
| `variant?: 'accent'|'success'|'warning'|'neutral'|'error'`（默认 accent） | `variant` | 反射 `data-variant`（填充用 fillVariant，禁用时 `disabled`） |
| `isIndeterminate?: boolean` | `isIndeterminate` | 无 aria-valuenow/min/max/valuetext；slide / 脉冲动画 |
| `marks?: ReadonlyArray<{value,label}>` | `marks` | 标记在 progressbar 之外、可聚焦；`data-placement` fill/track |
| `isDisabled?: boolean` | `isDisabled` | 填充 `data-variant="disabled"` + 轨道/文字降档 |
| `data-testid` | attrs 透传 | — |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

## DOM / ARIA 契约

```html
<div class="astryx-progress-bar" data-variant="accent">
  <div class="astryx-progress-bar__header">
    <span id="…">Upload</span>
  </div>
  <div class="astryx-progress-bar__track-container">
    <div role="progressbar" aria-valuenow="75" aria-valuemin="0" aria-valuemax="100"
         aria-labelledby="…" aria-valuetext="75%" class="astryx-progress-bar-track">
      <div class="astryx-progress-bar-fill" data-variant="accent"
           style="--_progress-bar-fill:75%;--_progress-bar-move:0ms;…"></div>
    </div>
    <span role="img" aria-label="Goal" tabindex="0" class="astryx-progress-bar-mark"
          data-variant="accent" data-placement="track" style="inset-inline-start:80%"></span>
  </div>
</div>
```

- determinate：填充宽度经内联 `--_progress-bar-fill` + `transform` 滑动（compositor 动画，不直接内联 width）；
- indeterminate：40% 宽 slide keyframes；reduced-motion 下 100% 宽 + 原地脉冲；
- aria-valuenow/min/max/valuetext 仅在 determinate 输出；label 通过 `aria-labelledby` 连线（含 VisuallyHidden 分支）；
- marks 在 `role="progressbar"` 之外（可独立聚焦），`data-placement` 反映填充内/裸轨道。

## 已登记偏差

- 标记通过共享 Tooltip 的位置与事件控制器显示标签。固定版延迟加载控制器，Vue 静态导入。
- 粗指针下，标记按实际轨道宽度和 16px 最小填充长度计算位置状态。填充和脉冲使用共享 motion 表，触摸尺寸变化待浏览器复验。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/ProgressBar  # 24/24 ✅
node scripts/parity/parity-dom.mjs ProgressBar                          # 23/23 ✅
node scripts/parity/parity-css.mjs ProgressBar                          # keys 29 · ✅29 · ❌0
```
