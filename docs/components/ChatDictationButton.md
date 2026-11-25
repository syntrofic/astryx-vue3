# Chat Dictation Button

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Chat / Chat · 官方源码 `Chat`（9706 行）

ChatDictationButton is a toggle button that starts and stops voice dictation inside a chat composer. It pairs with useChatDictation to show a microphone icon when idle and animated frequency bars when listening. Place it in the sendActions slot of ChatComposer.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `dictation` | `UseSpeechRecognitionReturn` | ✅ | `` | The return value from useChatDictation or useSpeechRecognition. Controls all button state: listening, volume, bands, and toggle. |
| `size` | `'sm' \| 'md'` |  | `'md'` | Button size. Matches ChatComposer density. |
| `isHiddenWhenUnsupported` | `boolean` |  | `true` | When true, renders nothing if the browser does not support SpeechRecognition. When false, keeps the button visible but disabled. |
| `label` | `string` |  | `` | Accessible label override. Defaults to "Start dictation" or "Stop dictation" based on state. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`dictation`、`microphone`、`voice`、`speech`、`recording`、`stt`、`speech-to-text`、`voice-input`、`mic`

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。