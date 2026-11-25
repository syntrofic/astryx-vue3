# Chat Tool Calls

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

ChatToolCalls displays tool or function call invocations from an LLM response. Pass an array of calls and the component handles the rest: a single call renders inline, while multiple calls collapse into a summary with the latest call visible at the surface. Use it anywhere an AI agent shows what actions it took.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `calls` | `ChatToolCallItem[]` | ✅ | `` | Array of tool call data. Each item has name, status, target, duration, node, additions, deletions, stats, errorMessage, resultDetail, key, and data. status is one of 'pending', 'running', 'complete', or 'error' (defaults to 'complete'). |
| `label` | `string` |  | `` | Custom summary label shown for an expanded group. The translated call count is used when omitted. |
| `isExpanded` | `boolean` |  | `` | Controlled expanded state for the group. |
| `defaultIsExpanded` | `boolean` |  | `false` | Default expanded state when uncontrolled. |
| `onExpandedChange` | `(isExpanded: boolean) => void` |  | `` | Callback fired when the expanded state changes. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`tool`、`function`、`call`、`invocation`、`llm`、`agent`、`bash`、`edit`、`read`、`search`、`status`、`running`、`error`、`complete`、`diff`、`stats`

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。