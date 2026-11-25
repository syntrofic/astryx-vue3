# Chat Composer Input

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

Rich text input for the chat composer. Supports trigger menus (type @ or / to open a typeahead), inline tokens rendered as badges, message history recall with ArrowUp/Down, paste/drop file handling, and a 16px iOS font-size floor to prevent input zoom. Pass it to ChatComposer's input slot when you need more than a plain textarea.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `handleRef` | `React.Ref<ChatComposerInputHandle>` |  | `` | Imperative handle for programmatic control: insertToken, expandToken, insertText, focus, and getValue. |
| `value` | `string` |  | `` | Controlled input value. Pair with onChange for two-way binding. |
| `onChange` | `(value: string) => void` |  | `` | Called when the input value changes. The serialized string includes token placeholders. |
| `placeholder` | `string` |  | `'Type a message...'` | Placeholder text shown when the input is empty. |
| `maxRows` | `number` |  | `8` | Maximum visible rows before the input scrolls. Use a lower value in compact layouts. |
| `triggers` | `ChatComposerTrigger[]` |  | `` | Trigger definitions for typeahead menus. Each trigger specifies a character (@ or /), a search source, and an onSelect handler that returns the token to insert. Set hasMultiWordQuery: true when suggestions contain spaces (people, topics): the query then runs to a line break or about 64 characters instead of ending at the first space. Per-trigger emptySearchText (ReactNode) is the message when the query matched nothing. |
| `debounceMs` | `number` |  | `150` | Debounce delay for async search sources to avoid excessive network requests. |
| `hasHistory` | `boolean` |  | `true` | Enable ArrowUp/Down to recall previously submitted messages. |
| `label` | `string` |  | `'Message input'` | Accessible label announced by screen readers. |
| `isDisabled` | `boolean` |  | `false` | Disables the input. Use during streaming or when a prerequisite is unmet. |
| `onPaste` | `(event, text) => boolean \| void` |  | `` | Called when plain text is pasted. Return true after handling the text yourself; otherwise ChatComposerInput inserts it or applies paste-as-token behavior. |
| `pasteAsToken` | `UseChatPasteAsTokenReturn \| false` |  | `` | Paste-as-token behavior. By default, plain-text pastes over 200 characters become expandable tokens. Pass false to keep every text paste inline, or provide useChatPasteAsToken() to customize the conversion. |
| `onFiles` | `(files: File[]) => void` |  | `` | Called when files are pasted or dropped onto the input. Use to handle attachments. |
| `onSubmit` | `(value: string) => void` |  | `` | Called when the user presses Enter without Shift. The serialized value includes token placeholders. |
| `onKeyDown` | `(event) => void` |  | `` | Key-down handler invoked before the built-in Enter/history behavior (after any open trigger menu). The seam for platform-specific keys: call event.preventDefault() to suppress the default submit (e.g. newline on a touch keyboard), or act on the event yourself to add behavior (e.g. submit on Cmd/Ctrl+Enter). IME composition is always respected; Enter never submits mid-composition. |
| `enterKeyHint` | `'enter' \| 'done' \| 'go' \| 'next' \| 'previous' \| 'search' \| 'send'` |  | `'send'` | What the Return key of a touch keyboard says (the native enterkeyhint). Enter sends the message, so it defaults to send and iOS shows its Send key. When onKeyDown makes Enter insert a line break on touch keyboards, pass enter so the key shows Return again. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。