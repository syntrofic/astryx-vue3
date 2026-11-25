# FormLayout 一致性报告

- 官方来源：`packages/core/src/FormLayout/FormLayout.tsx`（201 行）+
  `FormLayoutContext.ts`（71 行）+ `FormLayout.doc.mjs`
- Vue 实现：`packages/core/src/components/FormLayout/`
- 结论：DOM ✅（8 fixtures）/ 样式 ✅（keys 3 · ✅ 3 · ❌ 0）/ 行为 ✅（单测 8 用例）
- 覆盖：fixtures 8 条：默认 / vertical / horizontal / horizontal-labels /
  horizontal-labels + defaultOptionality(required|optional) / horizontal + defaultOptionality /
  empty。单测另覆盖：attrs 透传根元素、xstyle、direction 响应式更新、480px 断点与
  `@layer astryx-base`/无 scoped/无 `!important` 契约。
- 已登记偏差：
1. **layer-scoped context**（**TEMP-PENDING（G12：Layer 已移植，`createLayerScopedContext` 未移植）**）
     ('FormLayoutContext', 1, {direction: 'vertical'})`（Layer 边界重置为默认值）；Layer 未移植，
     Vue 版普通 `InjectionKey` + `inject(..., EMPTY)` 默认值语义一致，跨 Layer 不重置。
  2. **context value 承载**：官方普通对象（React 重渲染重读）；Vue 版 provide computed，
     `useFormLayoutContext()` 返回 `ComputedRef`（响应 direction/defaultOptionality 变化）。
  3. **`useFormLayoutContext` 导出**（Vue 增补）：官方为内部 `use(FormLayoutContext)`；
     Vue 公开导出 helper 供 Field 家族与输入控件复用（不改变 DOM/公开 API）。
- 未覆盖：默认断点之外的自适应行为（官方无其它断点）。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/FormLayout
  node scripts/parity/parity-dom.mjs FormLayout
  node scripts/parity/parity-css.mjs FormLayout
  ```
