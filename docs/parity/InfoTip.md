# InfoTip 一致性报告

- 官方来源：`src/InfoTip/InfoTip.tsx`（224 行）
- Vue 实现：`packages/core/src/components/InfoTip/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（点击钉住、ARIA、关闭栈）
- 覆盖：fixtures 4 条（默认/具名/size-md/size-lg）

## parity:css

`keys 1 · ✅ 1 · ⚠️ 0 · ❌ 0 · 多余属性 0`（trigger 的 17 条声明 + 共享焦点环，
焦点环来自 importedStyleModules 的 utils.json，允许内联）。

## parity:dom

4 个 SSR 用例均通过。0.7.23 的按钮使用 `aria-describedby` 引用隐藏的提示文本。
显示时该 ID 由浮层首个内容节点接替，`aria-controls` 则指向外层 `role="tooltip"`。
隐藏后移除 `aria-controls`，保留描述。`aria-expanded` 表示是否钉住提示。

## 已登记偏差

| # | 位置 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | 默认 label | 已接线：`label ?? t('@astryx.infoTip.label')`（`InfoTip.generated` 英文回退） | 有 Provider 时跟随 locale；无 Provider 时仍为 `More information` |
| 2 | 触摸热区 | ✅ 已接线（2026-11-25）：`useTouchHitArea(true)` + 按钮 `::after` 命中带（`docs/parity/composables.md` §5） | 粗指针下向 44px 扩张且不抢邻居；无 |
| 3 | 事件边界 | Vue 使用 `preventDefault()` 和 `stopPropagation()` | 阻止激活父级可点击区域，原生冒泡监听器也会受到影响。 |
| 4 | 稳定类 | 官方无 themeProps 目标 | 沿用官方现状：无 `.astryx-info-tip` 稳定类，仅有内部 BEM 类 |
| 5 | 按住与预览 | 使用共享 Tooltip 控制器及 Escape 关闭栈 | 真机触摸与读屏器播报仍需分别验证。 |
