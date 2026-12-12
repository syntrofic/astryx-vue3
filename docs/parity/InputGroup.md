# InputGroup 一致性报告

**0.7.23 提示描述**　计算输入项和按钮的末端圆角时，跳过浮层、标记、对话框和 `[data-astryx-tooltip-description]` 隐藏描述。首次打开提示前后保留相同的组边界。

**0.7.23 复核**　组合容器复用 Field 的单行高度，子控件填满该行。前缀和后缀使用控件边框令牌。中性浅色主题下 InputGroupText 的 5 组首屏逐像素对照均无差异。

- 官方来源：`packages/core/src/InputGroup/InputGroup.tsx`（230 行）+ `InputGroupContext.ts`（37 行）+
  `InputGroupInternalContext.ts`（19 行）+ `groupStyles.ts`（89 行）+ `InputGroup.doc.mjs`；
  组尺寸来自 `src/SizeContext/SizeContext.ts`
- Vue 实现：`packages/core/src/components/InputGroup/`
- 结论：DOM ✅（13 fixtures）/ 样式 ✅（keys 5 · ✅ 5 · ❌ 0，含 `groupStyles` 与 InputGroupText 的
  `text` 声明）/ 行为 ✅（单测 20 用例）
- 覆盖：fixtures 13 条：默认 / size（sm、lg；默认 md 由 default 覆盖）/ description / required /
  optional / disabled / labelHidden / status（error、warning、success）/ status 无 message /
  description+status+required 组合。单测另覆盖：size 上下文传播（`useSize`）、嵌套组禁用继承、
  aria-describedby 双 id 拼接、attrs 落在组容器（不是 Field 根）、xstyle、InputGroupText 组合。
- 已登记偏差：
  1. **`size` 传递方式**（上下文形状增补）：官方用独立 `SizeProvider`
     （`src/SizeContext/SizeContext.ts`，Tier 0 尚未移植），`useInputGroup()` 不含 size；
     Vue 版把 `size` 并入 `InputGroupContextValue`（与 ButtonGroup 既有做法一致），并导出
     `useSize(sizeProp, fallback='md')`。类型面多一个字段，DOM/公开 API 不变。
2. **layer-scoped context**（**TEMP-PENDING（G12：Layer 已移植，`createLayerScopedContext` 未移植）**）
     ('InputGroupContext', 1, null)` / `('InputGroupInternalContext', 1, {isDisabled:false})`；
     Layer 未移植，Vue 版为普通 InjectionKey（跨 Layer 不重置）。
  3. **`groupStyles` 导出形状**：官方 `stylex.create` 对象 → Vue 类名映射
     （`groupStyles.inGroup` / `groupStyles.buttonAddon`），声明在 `InputGroup.vue` `<style>`；
     类名是内部类（`astryx-input-group__item--*`），不参与 parity。
  4. **context value 承载**：官方普通对象（React 重渲染重读）；Vue 版 provide computed，
     `useInputGroup()` 返回解包后的普通对象、`useInputGroupContext()` 返回 computed。
- 未覆盖：跨 Layer/Portal 的 context 重置语义（依赖 Layer 子系统）。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/InputGroup
  node scripts/parity/parity-dom.mjs InputGroup
  node scripts/parity/parity-css.mjs InputGroup
  ```
