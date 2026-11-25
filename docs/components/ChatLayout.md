# Chat Layout

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Layout shell for full chat interfaces. Messages flow in normal page flow, composer is fixed to the bottom with a frosted glass dock. Set density (compact/balanced/spacious) to control spacing, message max-width, and blur layer sizing. Includes built-in auto-scroll, a "New messages" scroll-to-bottom button, and a frosted glass blur layer behind the composer. By default the layout root is the scroll container; pass scrollRef to delegate scrolling to a parent element or the document body. Where the visual viewport shrinks for the software keyboard, the composer stays on top of the keyboard, and a conversation at its newest message stays there. In Chrome on Android the composer rides Gboard’s slides in step with them. In Safari on iOS (in the browser and as a home-screen app) and in Firefox for Android, it moves above the keyboard once the browser reports it. On a touch screen, in a top-level page, every way into the composer’s text (a tap, the keyboard’s previous and next buttons, Tab, the input’s focus()) focuses it without scrolling the page; under a mouse or inside an iframe the browser’s own focus applies. Where your page sets interactive-widget=resizes-content, Chrome on Android shrinks the page for the keyboard itself and the composer stays above it without moving (see the browser-support guide).

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Message content: typically ChatMessageList. Flows naturally in the page and scrolls with the container. |
| `composer` | `ReactNode` | ✅ | `` | Composer element: typically ChatComposer. Fixed to the bottom with a frosted glass dock. |
| `emptyState` | `ReactNode` |  | `` | Content shown when children is empty. Centered vertically in the message area. |
| `scrollButton` | `ReactNode \| null` |  | `` | Scroll-to-bottom button rendered above the composer. Defaults to ChatLayoutScrollButton with auto-scroll integration. Pass null to hide. |
| `scrollRef` | `React.RefObject<HTMLElement \| null>` |  | `` | External scroll container ref. When provided, auto-scroll and scroll-to-bottom target this element instead of the layout root. Use when the chat is embedded in a page where a parent element or the document body scrolls. |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Visual density: controls dock padding, message-area max-width and inline padding, and the height of the frosted glass blur layer. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。