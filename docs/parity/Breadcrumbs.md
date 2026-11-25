# Breadcrumbs 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Breadcrumbs/`
  `Breadcrumbs.tsx`（174 行）+ `Breadcrumbs.doc.mjs` + `Breadcrumbs/index.ts`
  （同目录 `BreadcrumbItem.tsx` 见 [BreadcrumbItem.md](./BreadcrumbItem.md)）
- Vue 实现：`packages/core/src/components/Breadcrumbs/`（`Breadcrumbs.vue`、
  `breadcrumbContext.ts`、`Breadcrumbs.types.ts`、`Breadcrumbs.fixtures.ts`、
  `Breadcrumbs.test.ts`、`index.ts`、`README.md`）
- 结论：DOM ✅（9 fixtures，0 ❌）/ 样式 ✅（18 style keys，0 ❌）/ 行为 ✅
  （variant/separator 上下文、自定义 label、`#separator` 插槽、attrs/xstyle 透传）

## 覆盖

- fixtures 9 条：`default`（3 个 `<li>` 占位子节点）、`empty`、`supporting`、
  `custom-label`、`separator-angle`（`›`）、`separator-arrow`（`→`）、
  `supporting-separator`、`caller-class`、`data-testid`。
- parity:dom 只能构造原生元素，children 用 `<li>` 占位（Breadcrumbs 根 DOM 与
  children 是否真是 BreadcrumbItem 无关）；真实 item 组合、分隔符插槽、
  自动当前项在 `Breadcrumbs.test.ts` / `BreadcrumbItem.test.ts` 覆盖。
- 样式：官方 `navStyles.root`（1 声明）+ `listStyles.root`（7 声明）逐条内联；
  spec 的其余 16 个 style key 来自同目录 `BreadcrumbItem.tsx`，由
  `BreadcrumbItem.vue` 的 `<style>` 提供（parity:css 按目录聚合全部 `.vue`）。

## DOM / 行为对齐要点

- `<nav aria-label="Breadcrumb" class="astryx-breadcrumbs" data-variant="default">` +
  `<ol>`，无额外包裹元素；`data-variant` 默认值也输出（主题契约）。
- `label` 覆盖 `aria-label`；`rest` attrs 在官方 `mergeProps` 之后展开
  （调用方可用 attrs 覆盖，Vue 版同序）。
- 上下文向 item 传 `variant` / `separator`：Provide 为 `computed`，props 变化响应式更新。
- `#separator` 插槽等价官方 ReactNode `separator`：同一内容在每个 item 的分隔符
  span（`aria-hidden`）里重复渲染。
- `xstyle` → 内联样式（ADR-5）；`className`/`style` 与 attrs 合并顺序同官方。

## 已登记偏差

1. **i18n（已接线，2026-11-25）**：`label` 默认值走共享 translator（`@astryx.breadcrumbs.label`；`registerEnglishFallback(generated-english/Breadcrumbs)`，无 Provider 时英文 `Breadcrumb`）。
   英文回退 `'Breadcrumb'`。i18n 移植后改为 `t('@astryx.breadcrumbs.label')`。
2. **layer-scoped context**：官方 `createLayerScopedContext` 在层边界复位默认值；
   Vue 版用普通 provide/inject + 官方默认值（面包屑不跨层渲染内容，实际无影响）。
3. **`xstyle` 形态**：官方为 StyleX 原子类，Vue 版为内联样式（ADR-5 已批准模式）。

- 单测：9 用例（`Breadcrumbs.test.ts`）+ 18 用例（`BreadcrumbItem.test.ts`），共 27。

## 未覆盖 / 后续

- children 为真实组件的组合自动化（parity harness 限制）；已由单测覆盖。
- i18n provider 接入（等 InternationalizationProvider 移植）。
