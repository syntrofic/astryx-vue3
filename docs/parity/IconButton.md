# IconButton 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/IconButton/IconButton.tsx`（33 行）
  + `index.ts` + `IconButton.doc.mjs`
- Vue 实现：`packages/core/src/components/IconButton/`
- 结论：**DOM ✅ / 样式 ✅（n/a）/ 行为 ✅**
- 覆盖：fixtures 11 条 —— default / primary-sm / ghost-lg / destructive /
  loading / disabled / href / elevation，以及 tooltip 3 条（与名称不同 / 相同 /
  ghost-sm）；`icon` 用字符串保持 JSON 可序列化。
- 自动化结果：
  - `parity:dom -- IconButton`：**fixtures 11/11 ✅**
  - `parity:css -- IconButton`：官方 `IconButton.tsx` **无 `stylex.create`**（零声明），
    Vue 版同样无 `<style>` → 工具判为 **n/a ✅**（无多余属性）
  - `vitest run packages/core/src/components/IconButton/IconButton.test.ts`：**8/8 ✅**
- tooltip：官方薄包装原样把 `tooltip` 交给 Button，所以 SSR 注入形态完全继承 Button
  （悬空 `aria-describedby` + 惰性 `<template>` 哨兵；`isIconOnly` → 可访问名 = `label`，
  tooltip 与 `label` 相同时不输出 `aria-describedby` 但仍渲染哨兵）。实现与证据见
  `docs/parity/Button.md` 的「tooltip 的 SSR 注入」一节。
- 已登记偏差：**无**。
  - 官方实现是 `<Button {...props} icon={icon} isIconOnly />` 的薄包装，不新增 DOM、
    不新增样式；Vue 版逐条复刻（`isIconOnly` 固定 true、`icon` 作为插槽/prop 传入）。
  - `class` / `style` / `aria-*` / `data-*` 由 Button 合并透传，无额外 wrapper。
- 未覆盖/后续：
  - fixtures 的 `icon` 为字符串（ReactNode 不可 JSON 序列化）；复杂图标元素由
    `IconButton.test.ts` 的 `icon` 插槽用例覆盖；
- 继承 Button 的已登记偏差（截断标签 tooltip→W10-A01、Icon 默认尺寸→G11、InputGroup 尺寸→G11；
  触摸命中区经 Button 已接线，见 `docs/parity/composables.md` §5），
    InputGroup、触摸命中区测量；见 `docs/parity/Button.md`）。
