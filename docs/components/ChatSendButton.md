# Chat Send Button

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Circular send/stop toggle button for the chat composer. Place it inside ChatComposer where it reads context automatically: no wiring needed. When streaming starts, the button switches from a primary send icon to a secondary stop icon. Override any context value via props for standalone or custom usage.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isStopShown` | `boolean` |  | `` | Whether the stop button is shown. Defaults to context value. |
| `isDisabled` | `boolean` |  | `` | Whether the send button is disabled. Defaults to !canSend from context. |
| `onSend` | `() => void` |  | `` | Called when the user clicks send. Defaults to context onSubmit. |
| `onStop` | `() => void` |  | `` | Called when the user clicks stop during streaming. Defaults to context onStop. |
| `sendIcon` | `ReactNode` |  | `` | Custom icon for the send state. Defaults to arrowUp from icon registry. |
| `stopIcon` | `ReactNode` |  | `` | Custom icon for the stop state. Defaults to stop from icon registry. |
| `size` | `'sm' \| 'md'` |  | `'md'` | Button size. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。