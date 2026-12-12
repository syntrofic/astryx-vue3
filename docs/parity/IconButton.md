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
- `IconButton` 通过 `Button` 渲染提示，使用 `label` 比较名称。0.7.23 在提示与名称不同时，
  让 `aria-describedby` 先指向隐藏文本，首次显示后指向浮层内的内容节点。
  两者相同时不追加描述，仍保留 `<template>`。详见 [Button](Button.md)。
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
