# Chat 家族 一致性报告

- 官方来源：`packages/core/src/Chat/`（14 个公开组件；约 9.7k 行）+ 各 `*.doc.mjs` + `Chat.doc.mjs`
  - ChatComposer (619) / ChatComposerDrawer (372) / ChatComposerInput (1007) /
    ChatDictationButton (209) / ChatLayout (502) / ChatLayoutScrollButton (188) /
    ChatMessage (311) / ChatMessageBubble (346) / ChatMessageList (364) /
    ChatMessageMetadata (178) / ChatSendButton (140) / ChatSystemMessage (166) /
    ChatTokenizedText (195) / ChatToolCalls (739) + 内部 ChatPastedTextToken (135)
  - Hooks：useChatStreamScroll (466) / useChatNewMessages (142) / useChatPasteAsToken (95) /
    useSpeechRecognition (478) / useChatDictation (495) / useChatKeyboard (499，lift 子集已移植)
  - 内部：ChatContext (127) / chatComposerSelection (401) / chatMessage.vars (18) /
    keyboardSurface (39) / pastedTextLabel (23) / useChatComposerTokens (309) /
    useTriggerMenu (1029)
- Vue 实现：`packages/core/src/components/Chat/`（18 个 SFC：14 个公开组件 +
  ChatComposerTokenElement + 内部 ChatPastedTextToken / ChatToolCallRow + 家族占位 Chat.vue）
- 结论：DOM ✅（L2：136/136 fixtures 通过，15/16 组件；`Chat` 家族占位 n/a）/
  样式 ✅（L3：199 个 style key → 191 ✅ + 3 个 ⚠️ + 5 个 n/a 登记，
  0 ❌、0 多余属性）/ 行为 ⚠️（触发菜单 UI 与键盘 ride 等见下方 GAP 清单；
  软件键盘 lift 与长粘贴 tap-stop 已落地）
- 覆盖：fixtures 共 15 组（Chat 家族占位 2 条；其余每组件 4–19 条），覆盖 3 个 sender、
  3+ 档 density、bubble variant/group/width、5 个消息状态、4 个 tool call 状态、
  layout 空状态/滚动按钮分支、composer 槽位与状态条、input 受控/禁用/enterKeyHint。

## L2（parity:dom）结果与已知限制

**结果：fixtures ✅ 136 / ❌ 0 · 组件 15/16 通过**（`Chat` = n/a，官方无 React 导出）。

`node scripts/parity/parity-dom.mjs ChatMessage ChatMessageBubble ChatMessageList ChatMessageMetadata
ChatSystemMessage ChatTokenizedText ChatSendButton ChatDictationButton ChatLayout ChatLayoutScrollButton
ChatComposer ChatComposerDrawer ChatComposerInput ChatToolCalls ChatComposerTokenElement Chat`

- 文本/数字形态的 ReactNode props（avatar/name/metadata/icon/emptyState/headerActions…）
  与字符串 slot 内容可直接走 fixtures 比较；富元素/组件/函数型 props（`renderDetail`、
  `scrollToTopAction`、`onClick`、`dictation.toggle` 等）不能 JSON 序列化，由单测覆盖，
  但**非函数字段**（如 dictation 的 isSupported/isListening/bands/volume）仍在 fixture
  中参与比较。
- `Chat` 家族占位：官方没有 `Chat` React 导出，parity:dom 记为 **n/a**（与 Layer 同类）。
- id 连线（`aria-labelledby` / `aria-controls` / `aria-describedby` / `for`）由归一化器
  按文档顺序映射；Vue `useId()` 与 React `useId()` 值不同属预期，只比较存在性与引用关系。
- 逐字符对齐的框架产物（均非 Vue 发明，而是官方 SSR 输出的一部分，已在实现中照抄）：
  - `ChatComposerDrawer` 的折叠行带官方 `stylex.defaultMarker()` 生成的
    `x-default-marker` 类（该名字不符合 StyleX 哈希类正则，L2 会参与比较）；
  - `ChatMessageBubble` 名前行是 React 裸属性 `data-chat-name` SSR 为
    `data-chat-name="true"`；Vue 用 `:data-chat-name="true"` 复刻同一值；
  - `ChatMessageBubble` 的数字 `width` 在官方 StyleX 动态样式里补 `px`
    （`--custom:320px`），Vue 的 CSS 变量值同样输出 `${width}px`。

## L3（parity:css）结果与已知限制

**结果：199 个 style key · 191 ✅ · 3 ⚠️ · 5 个 n/a 登记
（ChatToolCalls pile 等视觉声明面保留）· 0 ❌ · 多余属性 0 ·
`@layer astryx-base` ✅。**
ChatComposer 的平面边框和悬停内阴影使用 `--color-border-control`。两档悬停阴影仅在支持悬停的设备生效。
余下 3 个提示为 ADR-4 动态值，涉及
`ChatLayout.messageAreaEndRoom`、`ChatLayout.dockLift`、`ChatMessageBubble.sizing`。
其它结论：

官方 `Chat` 目录的 StyleX spec（`docs/specs/css/Chat.json`，199 个 style key）整体作为
一个单元比较；Vue 侧把每个组件的声明逐条放进各自 SFC 的 `<style>` 块：

- 动态值按 ADR-4 处理，parity-css 的「官方动态值 → var()」⚠️ 属**已批准模式**：
  - `ChatMessageBubble` 的 `width`（`--astryx-chat-message-bubble-width`）
  - `ChatLayout` 的 `messageAreaEndRoom` / `dockLift`（`--astryx-chat-layout-message-end-room` /
    `--astryx-chat-layout-dock-lift`）
  - `ChatMessageMetadata` 的 keyframes `animation-name`（抽取器丢弃 keyframes 标识符）
- 官方 `ChatComposer.styles.textarea` 是**未被应用的死样式**（默认输入是
  ChatComposerInput）；Vue 同样保留声明面（内部类，不输出到 DOM）。
- 0.7.23 的 ChatToolCalls 只声明 `listIndented`、`pileCard`、`pileCard1` 和 `pileCard2`，没有将这些键用于渲染。它们和 textarea 保留 n/a。
- `useTriggerMenu` 的样式由实际菜单渲染消费。`ChatComposerInput.test.ts` 在插入点触发异步搜索，检查加载、分组、选项及空态。
- `ChatMessage.avatarOffset` 的 `:has([data-chat-name])` 规则逐字符保留；
  `ChatComponentBubble` 的 `display: none`（`:empty`）分支同样保留声明。

## 已登记偏差

ChatLayout 使用默认插槽的渲染结果判断空态。空节点和条件关闭后改走共享空态。外部滚动引用还未绑定时等待外部元素，固定停靠区的尺寸观察随滚动模式切换。Comments pane 复用同一个空态入口。SSR 和浏览器交互待验收。

1. **上下文作用域**：Chat 家族使用共享的 Layer 作用域上下文。
2. **i18n**：Chat 组件读取 Provider 的翻译，缺省使用官方 per-component 英文目录，长粘贴计数使用共享 ICU 格式化。
3. **触发菜单**：Popover 使用与官方同形的 caret Range 定位 span。支持防过期查询、分组、加载和空态、ARIA、键盘及指针选择。
4. **软件键盘**：ChatLayout 共享键盘高度、布局 guide 与 ride；停靠焦点由 tap 接管和 `refuseFocusReveal` 管理。Done 将焦点停放在 composer group，动画结束按实际滚动位移接管消息区位置。
5. **语音**：临时听写文本、持续高音量转大写和可选提示音均已接线。Vue 的口述复用底层语音的单个分析器，临时文本不计入提交值。
6. **长粘贴 token**：触摸和笔输入保留局部操作，鼠标仍可选择文本。
7. **token 粘贴边界**：选区位于 token 内时移动到其后的空格并插入。组件与调用方共用公开 `useChatComposerTokens`。
8. **共享 ResizeObserver 池**：Chat 的停靠区与消息测量复用共享 observer。
9. **`ChatComposerInput.handleRef`**：React ref → Vue 模板 ref + `defineExpose`；
   `xstyle` 在 Vue 为普通 CSS 对象（ADR-5）。
10. **`chatMessage.vars`**：官方 `defineVars` 在 `:root` 声明 `--_chat-avatar-offset`；
    仓库的 `styles/tokens.css` 已包含该默认值（逐字符一致），Vue 组件只在自身
    `:has([data-chat-name])` 规则中覆写。
11. **`focusOutline` / `inputWrapperStyles.textField` 共享模块**：官方 import 的 StyleX
    共享模块（`utils/focusOutline.stylex`、`Field/inputStyles.stylex`）在 Vue 中内联为
    组件内规则（`:focus-visible` 的 outline 令牌、`transition-duration`），声明值逐条一致。

## 测试注记

- jsdom 的 `Selection.addRange()` 不生效（`rangeCount` 恒 0），因此
  **ArrowUp/ArrowDown 历史回放**在 jsdom 里无法驱动；该分支按官方逐行移植，
  单测覆盖「提交后清空」与「不提交空内容」，历史回放需真实浏览器验收。
- 本波次新增 `ChatPastedTextToken.test.ts`（3 cases）：触摸/笔点按取消合成
  mousedown、鼠标按下不取消。W10-A06 新增 `ChatLayout` 键盘 ride 1 例。
  `vitest run packages/core/src/components/Chat` 现为 **17 files / 138 tests ✅**。
- `ChatComposerInput` 的受控 `value` 与官方一致：SSR 输出空编辑器 + 占位层，
  挂载后由 effect 写入 DOM；单测覆盖「挂载后写入」。

## 未覆盖 / 后续

- ChatMessageList 按上游使用普通布局与顶部懒加载哨兵，应用可以自行决定如何分页或窗口化。

## 验收命令

```bash
export PATH=$REPO_ROOT/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Chat
node scripts/parity/parity-css.mjs Chat
node scripts/parity/parity-dom.mjs ChatMessage ChatMessageBubble ChatMessageList ChatMessageMetadata \
  ChatSystemMessage ChatTokenizedText ChatSendButton ChatDictationButton ChatLayout \
  ChatLayoutScrollButton ChatComposer ChatComposerDrawer ChatComposerInput ChatToolCalls \
  ChatComposerTokenElement Chat
node scripts/audit-contract.mjs
```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**ChatMessageBubble（2/12 ❌）**

- **现象**：`variant-ghost` 官方 640×20 vs Vue 640×44（`ghost-width-percent` 同）。
- **根因**：官方 `styles.ghost`（padding-block:0）在 density 样式之后应用；Vue 的
  `.astryx-chat-message-bubble--ghost`(0,1,0) 被 `[data-density]`(0,2,0) 的 padding-block 反压。
- **修法**：复合选择器 `.astryx-chat-message-bubble[data-density].astryx-chat-message-bubble--ghost`(0,3,0)。
- **修复后**：12/12 ✅、最大差异率 0.000%。

**ChatSystemMessage（2/6 ❌ `divider` / `divider-with-icon`，官方 800×20 vs Vue 800×28）**

- **根因**：官方两个分支互斥——`divider` 分支只应用 `styles.dividerWrap`（width:100%），default 分支才应用
  `styles.root`（居中 flex / padding-block / supporting 字号）。Vue 把基类 `astryx-chat-system-message`
  无条件套在 divider 根上（内部 BEM 类 L2 归一化看不到），多出 padding 与字号差。
- **修法**：`ChatSystemMessage.vue` 的基类规则限定 `[data-variant='default']`。
- **修复后**：6/6 ✅、最大差异率 0.000%。
本轮按要求暂缓自动验收。
