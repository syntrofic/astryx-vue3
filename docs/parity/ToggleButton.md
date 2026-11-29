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
  - 组按压跟踪和组级触摸带已接入。成员有值时使用组跟踪器，触摸与触控笔待浏览器核验；
  - `pressedIcon` 仅支持 prop 形态（插槽形态见 README 映射表）；
  - Tooltip（Button 透传）：✅ 已接通（`tooltip` 透传给 Button 的 Tooltip/Layer 接线）；
  - 官方 `useOptimistic` 在 Suspense 下的行为（Vue 无对应机制）。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 按下态补 `color: inherit`：官方 `pressedStyles.background` 的 `color: {default: null, …}` 在 StyleX 合并中撤销 ghost 的 `color`（官方按下态按钮无 color 原子类，文字继承父级）。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
