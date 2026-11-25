# Chat 家族（Vue 3 移植）

官方来源：`@astryxdesign/core@0.7.17 src/Chat/`（14 个公开组件 + 2 个 hook + 内部 helper，约 9.7k 行）。
本目录逐条移植：DOM 层级/条件渲染、`aria-*`、`data-*` 反射、StyleX 声明、键盘/滚动/粘贴行为。

## 目录

| 文件 | 官方来源 | 说明 |
| --- | --- | --- |
| `ChatMessage.vue` | `ChatMessage.tsx` (311) | 发送者上下文包装器（article + aria 标签） |
| `ChatMessageList.vue` | `ChatMessageList.tsx` (364) | `role="log"` 消息容器（aria-live / aria-busy / 空状态 / 顶部哨兵） |
| `ChatMessageBubble.vue` | `ChatMessageBubble.tsx` (346) | 气泡（sender-aware 背景 / group 圆角 / width 动态值） |
| `ChatMessageMetadata.vue` | `ChatMessageMetadata.tsx` (178) | 时间戳 · 页脚 · 状态行 |
| `ChatSystemMessage.vue` | `ChatSystemMessage.tsx` (166) | 居中系统消息（default / divider） |
| `ChatLayout.vue` | `ChatLayout.tsx` (502) | 布局外壳（滚动跟随 / dock / 毛玻璃 / 滚动按钮） |
| `ChatLayoutScrollButton.vue` | `ChatLayoutScrollButton.tsx` (188) | 滚动到底部胶囊按钮 |
| `ChatComposer.vue` | `ChatComposer.tsx` (619) | 输入壳体（槽位 / 状态条 / 同心圆角 / 键盘焦点 ring） |
| `ChatComposerInput.vue` | `ChatComposerInput.tsx` (1007) | contentEditable 富输入（提交 / 历史 / 粘贴 / token） |
| `ChatComposerDrawer.vue` | `ChatComposerDrawer.tsx` (372) | 可折叠抽屉（disclosure + grid 高度动画） |
| `ChatSendButton.vue` | `ChatSendButton.tsx` (140) | 发送/停止切换按钮 |
| `ChatDictationButton.vue` | `ChatDictationButton.tsx` (209) | 语音输入按钮（均衡器条） |
| `ChatTokenizedText.vue` | `ChatTokenizedText.tsx` (195) | 文本中 token 内联替换 |
| `ChatToolCalls.vue` | `ChatToolCalls.tsx` (739) | 工具调用单条/分组折叠 |
| `ChatComposerTokenElement.vue` | `ChatComposerInput.tsx` 末尾 | token 元素包装（`data-astryx-token`） |
| `ChatPastedTextToken.vue` | `ChatPastedTextToken.tsx` (135) | 长粘贴 token（内部，官方不导出） |
| `Chat.vue` / `Chat.types.ts` | `Chat.doc.mjs` | 家族文档占位（官方无 `Chat` 组件）+ 家族类型面 |
| `ChatContext.ts` | `ChatContext.tsx` (127) | provide/inject 上下文 |
| `useChatStreamScroll.ts` | `useChatStreamScroll.ts` (466) | 弹簧滚动跟随 |
| `useChatNewMessages.ts` | `useChatNewMessages.ts` (142) | 新消息检测 |
| `useChatPasteAsToken.ts` | `useChatPasteAsToken.ts` (95) | 长粘贴转 token |
| `useSpeechRecognition.ts` | `useSpeechRecognition.ts` (478) | SpeechRecognition 封装 |
| `useChatDictation.ts` | `useChatDictation.ts` (495) | 语音输入 hook |
| `i18n.ts` | `i18n/generated-english/Chat/*` | 共享 Provider 翻译及官方英文回退目录 |
| `chatComposerSelection.ts` | `chatComposerSelection.ts` (401) | contentEditable Selection/Range 工具 |
| `speechAnalyser.ts` | `useSpeechRecognition.ts` / `useChatDictation.ts` | 音量分析器（官方两份实现合一） |

## API 映射（React → Vue）

| React | Vue |
| --- | --- |
| `children` | 默认插槽 |
| `avatar` / `name` / `metadata` / `icon` / `emptyState` / `headerActions` … | 文本/数字走同名 prop（parity fixtures 用），任意节点走同名具名插槽（插槽优先） |
| `className` | `class`（函数式组件也接受 `className` prop 作迁移别名） |
| `style` | `style` |
| `xstyle`（StyleX） | `xstyle`（普通 CSS 对象/数组，ADR-5） |
| `ref` / `handleRef` | 模板引用与 `handleRef` 都提供编辑器操作。句柄支持插入或展开令牌、插入文本、聚焦及读取值 |
| `onXxx` 回调 props | 同名 prop 保留；非原生回调额外 emit 同名事件（`expandedChange` / `collapsedChange` / `update:value` / `submit`） |
| `useControllableState` | 受控判定 + `update:*` 事件（`ChatComposer.value`、`ChatComposerDrawer.isCollapsed`、`ChatToolCalls.isExpanded`、`ChatComposerInput.value`） |

## 关键实现约定

- 根元素只用 `themeProps('<kebab>', {...})`：稳定类 + `data-*` 与官方逐字符一致
  （如 `ChatMessage` → `astryx-chat-message` + `data-sender` + `data-density`）。
- 内部元素只用 `astryx-<kebab>__part` / `--modifier` 类；**不新增 `data-*`**（parity:dom 会逐属性比较）。
- 动态值形态镜像官方编译产物：`ChatMessageBubble.width` / `ChatLayout` 的
  end-room 与 dock lift 都是「类 + 内联 CSS 变量」；`ChatComposerInput` 的
  `max-height` 与 `ChatDictationButton` 的均衡器条是**内联 style**。
- 所有样式包在 `@layer astryx-base`，非 scoped，令牌一律 `var(--token)`。
- SSR 安全：所有 DOM/window 访问在 `onMounted` 或事件回调内；SSR 输出不含任何
  client-only 状态（滚动、测量；键盘 lift 由 `onMounted` 订阅后设置）。

## 编辑器、键盘与语音

- `ChatComposerInput` 的触发词菜单使用 caret Range 定位，支持同步及异步查询、分组、状态播报、键盘和指针选择。
- `useChatComposerTokens` 提供独立的 token 编辑逻辑，供内容编辑器插入、展开、清理和处理粘贴边界。
- ChatLayout 处理键盘抬升、Android 键盘动画、浏览器 reveal-pan、触摸焦点接管与 Done 键停放焦点。
- 语音输入使用 Provider 的 locale，显示临时听写文本，并支持音量驱动大写和可选提示音。
- Vue 的口述与底层语音 hook 共用同一个音量分析器。应用通过模板 ref 读取输入手柄。

## 历史验收记录

```bash
node_modules/.bin/vitest run packages/core/src/components/Chat     # 17 files / 137 tests ✅
node scripts/parity/parity-css.mjs Chat                            # 199 keys: 196 ✅ + 3 ⚠️(ADR-4) / 0 ❌
node scripts/parity/parity-dom.mjs ChatMessage … Chat             # 136/136 fixtures ✅（Chat n/a）
node scripts/audit-contract.mjs                                    # Chat ✅ 0 阻塞
```

`vue-tsc` 对本目录 0 错误（全项目剩余报错以其它代理范围为准）。

## 示例

```vue
<ChatLayout :composer="undefined">
  <template #composer>
    <ChatComposer :on-submit="send" placeholder="Type a message…" />
  </template>
  <ChatMessageList>
    <ChatMessage sender="assistant" name="Navi" avatar="N">
      <ChatMessageBubble>How can I help?</ChatMessageBubble>
    </ChatMessage>
    <ChatSystemMessage variant="divider">Today</ChatSystemMessage>
  </ChatMessageList>
</ChatLayout>
```

```vue
<script setup lang="ts">
import {ChatLayout, ChatMessageList, ChatMessage, ChatMessageBubble, ChatComposer} from '@syntrofic/core/Chat';
</script>
```

本轮按要求暂缓自动验收。
