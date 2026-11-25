# Info Tip

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / InfoTip · 官方源码 `InfoTip`（236 行）

An info icon that reveals help: a small "i" button. Hover and keyboard focus preview the help, and a click, tap, Enter, or Space pins it open until Escape, a second press, a press outside, or focus leaving. Use it next to labels, values, and metrics for permission notes, metric definitions, and field help. Its value over hand-composing Icon inside Tooltip is the pre-wired accessible trigger: a real button with an aria-label, Tab-reachable, tooltip on hover AND focus AND tap, and Escape dismissal. It follows the toggletip pattern: the button reports `aria-expanded="true"` while the help is pinned, and a screen reader hears the help once when it pins. Host `data-*` attributes reach the button; its name and disclosure attributes stay component-owned.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `content` | `ReactNode` | ✅ | `` | Content to display in the tooltip. Typically short, non-interactive text. Mirrors Tooltip's content prop. |
| `label` | `string` |  | `'More information'` | Accessible name for the trigger button. Defaults to the translated "More information". |
| `size` | `'xsm' \| 'sm' \| 'md' \| 'lg'` |  | `'sm'` | Size of the info icon (12px, 16px, 20px, 24px). Maps 1:1 to Icon sizes. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`info`、`tooltip`、`help`、`hint`、`affordance`、`icon`、`label`、`field`、`metric`、`definition`

## Vue 用法

# InfoTip — 信息图标帮助按钮

- 官方来源：`src/InfoTip/InfoTip.tsx`（224 行）
- Vue 实现：`packages/core/src/components/InfoTip/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `content`（ReactNode） | `content` prop（可序列化文本）或 `content` 具名插槽（透传给 Tooltip） |
| `label` | 同名 prop（缺省 `t('@astryx.infoTip.label')` = `"More information"`，`InfoTip.generated` 英文回退） |
| `size` | 同名 prop（IconSize：xsm/sm/md/lg，默认 sm） |
| `className` / `xstyle` / `style` | 同名 props / 原生 class / style |
| `ref`（按钮） | `defineExpose({el, button})` |

无 `emits`。行为：hover/焦点预览 → 点击/轻点/Enter/Space 钉住 → 再次触发、
Escape、外部按下、焦点离开关闭（Escape 由 Tooltip 的共享关闭栈处理）。

## 示例

```vue
<InfoTip content="Editors can change this field; viewers cannot." />
<InfoTip content="30-day rolling average." label="About this metric" size="md" />
```

## 已登记偏差

- i18n 已接线：`registerEnglishFallback(InfoTip.generated)` + `useComponentTranslator()`；默认 `label` = `t('@astryx.infoTip.label')`。
- `useTouchHitArea` 触摸热区未移植（TEMP-PENDING）。
- `stopInReactTree` 无 Vue 等价：click 只 `preventDefault()`，不阻断原生冒泡。
- 官方按钮没有 Astryx 稳定类（无 `themeProps` 目标），Vue 版同样只用内部 BEM 类
  `astryx-info-tip__trigger`（docs/02 §3.1 的官方现状例外）。

parity：CSS ✅ / DOM ✅（4 fixtures）。

## 一致性

# InfoTip 一致性报告

- 官方来源：`src/InfoTip/InfoTip.tsx`（224 行）
- Vue 实现：`packages/core/src/components/InfoTip/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（点击钉住、ARIA、关闭栈）
- 覆盖：fixtures 4 条（默认/具名/size-md/size-lg）

## parity:css

`keys 1 · ✅ 1 · ⚠️ 0 · ❌ 0 · 多余属性 0`（trigger 的 17 条声明 + 共享焦点环，
焦点环来自 importedStyleModules 的 utils.json，允许内联）。

## parity:dom

`fixtures 4 / ❌ 0`：`<button type=button aria-label aria-describedby aria-expanded>` +
`<template>` marker；图标为已移植的 Icon 组件。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 默认 label | 已接线：`label ?? t('@astryx.infoTip.label')`（`InfoTip.generated` 英文回退） | 有 Provider 时跟随 locale；无 Provider 时仍为 `More information` |
| 2 | 触摸热区 | ✅ 已接线（2026-11-25）：`useTouchHitArea(true)` + 按钮 `::after` 命中带（`docs/parity/composables.md` §5） | 粗指针下向 44px 扩张且不抢邻居；无 |
| 3 | 事件边界 | `stopInReactTree` 无 Vue 等价；click 仅 preventDefault | 包裹在可点击行/卡片内时，原生 click 仍会冒泡（Vue 原生事件语义，非合成阻断） |
| 4 | 稳定类 | 官方无 themeProps 目标 | 沿用官方现状：无 `.astryx-info-tip` 稳定类，仅有内部 BEM 类 |
| 5 | 按住/预览细节 | 依赖 Tooltip 的简化触摸与 press 处理 | 与 Tooltip 偏差 1–4 一致 |

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。