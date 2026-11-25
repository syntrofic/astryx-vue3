# Chat Composer

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Layout shell for a chat composer. Arranges named slots (drawer, header, input, footer, send) with chat-radius container, elevation, a keyboard-only editor focus ring, and concentric inner radius for child elements.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `onSubmit` | `(value: string) => void` | ✅ | `` | Called when the user submits a message. |
| `onStop` | `() => void` |  | `` | Called when the user requests to stop generation. |
| `isStopShown` | `boolean` |  | `false` | Whether the stop button is shown instead of the send button. |
| `value` | `string` |  | `` | Controlled input value. |
| `onChange` | `(value: string) => void` |  | `` | Change handler for controlled mode. |
| `placeholder` | `string` |  | `'Type a message...'` | Placeholder text shown when the input is empty. |
| `isDisabled` | `boolean` |  | `false` | Disables the composer. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Visual density. |
| `elevation` | `'none' \| 'low'` |  | `'low'` | Resting elevation of the composer body. `low` (the default) keeps today's raised look: low at rest, bumping to med on hover / focus. `none` flattens it and draws a border. Keyboard focus in the editor adds the shared focus ring in either presentation; pointer focus does not add that ring. |
| `drawer` | `ReactNode` |  | `` | Slot: collapsible drawer above the input: attachments, context chips, etc. Use ChatComposerDrawer. |
| `headerActions` | `ReactNode` |  | `` | Slot: left-aligned header actions (attach, mention buttons). Use icon-only size="sm" buttons. |
| `headerContext` | `ReactNode` |  | `` | Slot: right-aligned contextual info in the header (context window usage, ProgressBar, supporting text). |
| `input` | `ReactNode` |  | `` | Slot: custom input element. Replaces the default input. Use ChatComposerInput for trigger menus/tokens, or wire any input (plain textarea, rich editor) to the composition contract via useChatComposerContext(): read value/onChange/onSubmit/canSend and register a focus control on inputControlRef so body-click-to-focus works. |
| `footerActions` | `ReactNode` |  | `` | Slot: left-aligned footer actions (model selector, etc). |
| `sendActions` | `ReactNode` |  | `` | Slot: actions to the left of the send button. |
| `sendButton` | `ReactNode` |  | `` | Slot: custom send button. Replaces the default send/stop button. |
| `status` | `{ type: 'error' \| 'warning'; message?: string }` |  | `` | Status message rendered below (or above) the composer. |
| `statusPosition` | `'top' \| 'bottom'` |  | `'bottom'` | Where to render the status. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。