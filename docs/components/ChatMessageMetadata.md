# Chat Message Metadata

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Composable metadata row for chat messages. Renders timestamp, footer content, and delivery status in a single row. Direction reverses for user sender. Omits the row when both slots are omitted or non-rendering scalars and status is omitted.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `timestamp` | `ReactNode` |  | `` | Timestamp content: a string or Timestamp component. |
| `footer` | `ReactNode` |  | `` | Footer content: model info, reaction buttons, copy button. |
| `status` | `'sending' \| 'sent' \| 'delivered' \| 'read' \| 'error'` |  | `` | Message delivery status. Shows icon + label. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。