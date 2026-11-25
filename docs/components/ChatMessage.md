# Chat Message

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Sender context wrapper: handles avatar, name, metadata, and alignment based on sender role.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `sender` | `'user' \| 'assistant' \| 'system'` | ✅ | `` | Who sent this message: controls alignment and layout. |
| `children` | `ReactNode` | ✅ | `` | Free-form content: bubbles, asset lists, tool calls, images. Custom (non-bubble) children render flush with the message edge; wrap them in a ghost ChatMessageBubble to align them with the bubble text column. |
| `avatar` | `ReactNode` |  | `` | Avatar element rendered beside the message. Typically Avatar. `null`, booleans, and empty strings create no slot; any other content that renders nothing collapses its slot. |
| `name` | `ReactNode` |  | `` | Sender name rendered above the message body; it labels the message. `null`, booleans, and empty strings create no slot, and any other content that renders nothing collapses its slot; either way the message is labelled by the translated sender fallback. Use when the first child is raw content (not a bubble). If the first child is a bubble, put the name on the bubble's `name` prop instead. |
| `metadata` | `ReactNode` |  | `` | Metadata rendered below the message body. `null`, booleans, and empty strings create no slot; any other content that renders nothing collapses its slot. Use when the last child is raw content (not a bubble). If the last child is a bubble, put metadata on the bubble's `metadata` prop instead. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Visual density. Inherited from list context if not set. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。