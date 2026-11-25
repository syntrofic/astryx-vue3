# Chat Layout Scroll Button

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Floating scroll-to-bottom button that appears when the user scrolls away from the latest messages. It fades in as a compact icon button and expands to show a label when new messages arrive. ChatLayout renders this by default: pass a custom element to the scrollButton prop to override, or null to hide it entirely.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isVisible` | `boolean` | ✅ | `` | Whether the button is visible. Bind to a scroll-position check so the button only appears when the user has scrolled up. |
| `label` | `string` |  | `` | Optional label that expands the button (e.g. "New messages"). Use to signal unread content below the fold. |
| `onClick` | `() => void` | ✅ | `` | Click handler: typically scrolls to bottom and dismisses the new message indicator. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。