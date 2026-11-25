# Chat Message List

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Presentational message container with density context and infinite scroll support. Provides role="log" with aria-live="polite" for accessibility. A flex spacer pushes messages to the bottom when the list isn't full; set align="top" to start messages at the top instead.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Message elements: typically ChatMessage or ChatSystemMessage. |
| `emptyState` | `ReactNode` |  | `` | Content shown when the list has no messages. |
| `scrollToTopAction` | `() => Promise<void>` |  | `` | Async action fired when user scrolls to top. Use for loading older messages. Wrapped in useTransition: shows a spinner at the top while pending. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Visual density: flows to child messages via context. |
| `gap` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Gap between top-level message rows. Defaults to the selected density; override for LLM event streams or independent rows that need different spacing from density. |
| `align` | `'top' \| 'bottom'` |  | `'bottom'` | Vertical alignment when the list is shorter than its container. 'bottom' fills free space with a spacer so short conversations sit above the composer; 'top' omits the spacer so messages start at the top. Only affects a non-full list; overflowing lists scroll identically, preserving auto-scroll-to-bottom. |
| `isStreaming` | `boolean` |  | `false` | Whether an assistant message is actively streaming. Marks the log aria-busy so screen readers wait and announce the completed message once instead of re-announcing partial text on every token. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。