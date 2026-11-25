# ButtonGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ButtonGroup/ButtonGroup.tsx`（265 行）
  + `ButtonGroupContext.ts` + `index.ts` + `ButtonGroup.doc.mjs`
- Vue 实现：`packages/core/src/components/ButtonGroup/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（子集，见未覆盖）**
- 覆盖：fixtures 6 条 —— default / size-sm / size-lg+elevation-med /
  vertical+elevation-low / elevation-high / disabled。
  另用自定义对照脚本覆盖「ButtonGroup + 真实 Button 成员」4 条
  （horizontal / vertical-sm / disabled / elevation-med）。
- 自动化结果：
  - `parity:dom -- ButtonGroup`：**fixtures 6/6 ✅**
    （harness 的 React 侧只能传 `slots.default` 文本，成员真实组合行为另测）
  - 自定义按钮成员 DOM 对照（React `ButtonGroup` + `Button` children vs Vue 同构）：
    **4/4 ✅**（data-size/orientation/elevation、组内 `astryx-button--grouped` /
    `--group-horizontal|vertical`、`aria-disabled` 传播全部一致）
  - `parity:css -- ButtonGroup`：**keys 7 · ✅ 7 · ⚠️ 0 · ❌ 0 · 多余属性 0**
  - `vitest run packages/core/src/components/ButtonGroup/ButtonGroup.test.ts`：**11/11 ✅**
    （组上下文、单 Tab 停靠点、方向键/Home/End/回绕、全禁用组保留停靠点）
- 已登记偏差：
  1. context 携带 `size`：官方用独立 `SizeProvider`（`useSize`），Vue 版把 `size`
     并入 `ButtonGroupContextValue`（公开类型加法）。DOM 不变。
  2. 组 props 运行时变化：Vue provide 的是 setup 快照，已挂载成员不跟随运行时
     变化（官方 context 每 render 更新）。常规静态组无影响。
  3. `xstyle`：官方 StyleXStyles → 普通 CSS 对象（ADR-5，全局已批准偏差）。
- 未覆盖/后续：
  - 组按压跟踪（`useGroupPressTracking` / `useTouchPresentation`）与组级触摸命中带：
    `tracksPress` 用 `(pointer: coarse)` 近似，只输出 `astryx-button-group--tracking`
    （position: relative），不绘制 tracker（单控件命中带内核已移植，见
    `docs/parity/composables.md` §5；组级 `layerBelowChildren` 带仍随本项）；
  - `useListFocus` 的 PageUp/PageDown、隐藏元素可见性过滤、caret guard、
    `focusFollowsLastInput`、Escape 处理（ButtonGroup 官方配置未启用）。
