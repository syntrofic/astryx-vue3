# Command Palette Footer

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Overlay / CommandPalette · 官方源码 `CommandPalette`（1944 行）

Footer with keyboard guidance. CommandPalette renders the default arrow, Enter, and Escape hints automatically.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Custom footer content. When omitted, renders default keyboard hints via Kbd. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# CommandPaletteFooter 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPaletteFooter.tsx`（132 行）+ `CommandPaletteFooter.doc.mjs`（70 行）
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPaletteFooter.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**

## 覆盖

- `parity:dom`：3 fixtures 全 ✅——默认键盘提示（三个 `__hint` span，每个含 `Kbd`
  键帽 + 文案）/ 自定义 children / className。
- `parity:css`：`footer` / `hint` 两个 style key 全 ✅（flex wrap / gap `--spacing-4` /
  padding / supporting 字号 / secondary 色；hint 的 flex + gap `--spacing-1`）。
- 默认提示文案与官方 en fallback 一致：`Navigate`（↑/↓）、`Select`（↵）、
  `Close`（esc）；`Kbd` 复用已移植组件（平台感知符号，SSR 快照非 Apple）。

## 已登记偏差

- **i18n**：官方经 `useComponentTranslator` 取文案；Vue 版固定使用官方 en fallback
  （`CommandPalette.i18n.ts`，**TEMP-PENDING（W10-A02：i18n 已移植，本组件 shim 待替换）**）。
- **children 形态**：官方 `children ?? 默认提示`；Vue 版默认插槽优先，`children` prop
  字符串作为回退（ADR-5 的内容型 prop 映射）。

## 未覆盖 / 后续

- 视觉一致性（`parity:visual`）未运行。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。