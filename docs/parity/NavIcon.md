# NavIcon 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/NavIcon/NavIcon.tsx`（~70 行）
  + `NavIcon.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/NavIcon/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅
- 覆盖：fixtures 2 条（字符串 icon、空内容）。
- 已登记偏差：无。
  - 官方 `themeProps('nav-icon')` 只输出稳定类 `astryx-nav-icon`（无 data 属性），Vue 逐字符一致。
  - 官方 `styles.base` 的 9 条声明逐条翻译（含 `border-radius: 50%` 硬编码，官方源码同样硬编码）。
  - `icon: ReactNode` 在 Vue 中映射为默认插槽（ADR-5）；parity fixtures 用字符串
    prop 回退（React 侧不渲染插槽内容，因此不使用插槽 fixtures）。
- 未覆盖/后续：无。
