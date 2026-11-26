# ToggleButtonGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ToggleButton/ToggleButtonGroup.tsx`（311 行）
  + `index.ts`（官方 ToggleButtonGroup 源码/入口都位于 `src/ToggleButton/` 目录）
  + `ToggleButtonGroup.doc.mjs`
- Vue 实现：`packages/core/src/components/ToggleButton/ToggleButtonGroup.vue`
- 结论：**DOM ✅（自定义对照）/ 样式 ✅ / 行为 ✅**
- 覆盖：fixtures 5 条（`ToggleButtonGroup.fixtures.ts`）——
  single-default / single-none-selected / multiple / vertical-size-sm / disabled。
  另用自定义对照脚本（React 官方 `ToggleButtonGroup` + `ToggleButton` children
  vs Vue 同构）覆盖：single / multiple / vertical-sm / disabled / icon-only。
- 自动化结果：
  - `parity:dom` 未自动发现本组件：Vue 模块布局遵循官方（组件在
    `components/ToggleButton/` 目录），parity harness 按目录名 `<Name>/<Name>.vue`
    发现组件，因此 `ToggleButtonGroup` 没有独立目录。**改用自定义对照脚本**
    （`normalize.mjs` 同一归一化器）验证：**5/5 ✅**
    （role=group、aria-label、成员 class/data-*、aria-pressed、grouped 标记全部一致）
  - `parity:css -- ToggleButton`：ToggleButtonGroup.tsx 的 styles 由官方 spec 的
    `ToggleButton.json` 一并覆盖 → **keys 8 · ✅ 8 · ❌ 0**（其中 group/vertical/tracking
    即本组件样式）
  - `vitest run packages/core/src/components/ToggleButton/ToggleButtonGroup.test.ts`：
    **7/7 ✅**（role/aria-label、single 选中与取消、multiple 增删、size/disabled 传播、
    `change` / `update:value` 事件）
- 已登记偏差：
  1. **`onChange`**：ADR-5 —— 以 `change` 事件发出（single：`string | null`；
     multiple：`string[]`），并额外支持 `update:value`（`v-model:value`）。
     `onChange` 作为 prop 在 Vue 中即事件监听器，内部只 `emit` 一次。
  2. **context 快照**：`selectedValues` / `tracksPress` 通过 `reactive` 响应式；
     `size` / `isDisabled` 为 setup 时快照（官方 context 每 render 更新）。常规静态组无影响。
  3. **触摸呈现**：官方 `useTouchPresentation().isTouch` 决定 `tracksPress`；
     Vue 用 `(pointer: coarse)` 近似（SSR 首帧 false），组按压跟踪本体未移植。
- 未覆盖/后续：
  - 组按压跟踪（`useGroupPressTracking` / `PressGroupContext` / 组级 `layerBelowChildren`
    触摸命中带；单控件命中带内核已移植，见 `docs/parity/composables.md` §5）；
  - 自动 parity:dom：harness 的 React 侧只能把文本作为 children，无法构造
    官方 ToggleButton 子元素；如需纳入 CI，建议 Lead 扩展 harness 支持
    「子组件 fixture schema」或在 parity 文档登记为自定义对照；
  - 键盘行为：官方 ToggleButtonGroup 无 roving tabindex（成员各自为 Tab 停靠点，
    由浏览器原生行为处理），Vue 版一致，无额外实现。

## props API 差异（审计残留说明）

- **联合分支保持、成员放宽**：`ToggleButtonGroupRuntimeProps` 保留官方的
  `{type?: 'single'} | {type: 'multiple'}` 判别联合；两分支的 `value` / `onChange`
  放宽为可选——Vue 消费方可用 `v-model:value` / `@change` 替代必填回调 prop
  （emit 经 vnode props 同样调用传入的 `onChange`）。判别字段与分支结构不变。
