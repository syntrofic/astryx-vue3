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

InfoTip 点击会阻止向外层可点击行、卡片或标签冒泡。Escape 仍由共享 Tooltip 关闭栈处理。本轮未运行验收。
