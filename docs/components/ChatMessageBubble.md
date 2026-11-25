# Chat Message Bubble

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Styled content container for the chat "bubble." Reads sender from parent ChatMessage context to auto-style the background. Use filled for standard messages and ghost when content needs alignment without a visible boundary. Supports name/metadata slots aligned with bubble padding, and multi-bubble grouping via the group prop for consecutive messages from the same sender.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Bubble content: text, Markdown, or any ReactNode. |
| `variant` | `'filled' \| 'ghost'` |  | `'filled'` | Visual variant. 'filled' renders sender-colored background (default). 'ghost' renders transparent background but keeps padding for alignment. |
| `name` | `ReactNode` |  | `` | Sender name rendered above the bubble, aligned with bubble text padding. Use on the first bubble in a message. Non-rendering scalar values (null, undefined, booleans, and the empty string) omit the aligned wrapper; numeric 0 remains aligned. If the first content is raw (no bubble), use ChatMessage's `name` prop instead. |
| `metadata` | `ReactNode` |  | `` | Metadata content rendered below the bubble, aligned with bubble text padding. Use on the last bubble in a message. Non-rendering scalar values (null, undefined, booleans, and the empty string) omit the aligned wrapper; numeric 0 remains aligned. If the last content is raw (no bubble), use ChatMessage's `metadata` prop instead. |
| `group` | `'first' \| 'middle' \| 'last'` |  | `` | Position within a multi-bubble group. Controls corner radius reduction on the sender side. Leave unset for standalone bubbles (full radius). |
| `width` | `SizeValue` |  | `` | Width of the bubble (number = pixels, string = used as-is). When set, replaces the default max(80%, 280px) width cap. Combine with variant="ghost" to let custom content (an artifact card, attachments) span the full message column. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。