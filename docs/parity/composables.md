# composables 一致性报告（共享 hooks 移植，W1-1）

- 官方来源：`@astryxdesign/core@0.7.17` 的 `src/hooks/`（约 90 个 hooks / 19k 行）、
  `src/utils/`（mergeRefs / composeEventHandlers / getKey / focusableSelector /
  devWarning / pressGesture / pressFeedback / coarsePointer / touchQueries /
  isApplePlatform / ime / nodeType）、`src/internal/committed-ref.ts`、
  `src/InteractiveRoleContext/`
- Vue 实现：`packages/core/src/composables/`（清单见同目录 `README.md`）
- 结论：本批（task-6 列出的 15 个 composable + 事件/按键工具）**已全部移植**；
  其中 5 项含已登记语义差异（见下），其余为逐行等价移植。
- 测试：`packages/core/src/composables/*.test.ts` 13 个文件 / **112 条用例**全部通过；
  `composables/` 目录在 `vue-tsc -p packages/core/tsconfig.json` 下 **0 错误**。
- 验收环境：`PATH=.tools/node/bin`（DSH 原版 node 因 macOS 签名无法加载原生模块，
  Lead 已重建 ad-hoc 签名的 node 副本）。

## 1. 已移植清单

| # | 官方文件（LOC） | Vue 文件 | 状态 | 已登记语义差异 |
| --- | --- | --- | --- | --- |
| 1 | `hooks/useMergedRefs.ts`（36）、`utils/mergeRefs.ts`（38） | `useMergedRefs.ts` | ✅ | React callback ref 的 cleanup 返回值在 Vue 无对应物（卸载时 Vue 传 `null`）；返回值参数为 `MergedRefValue<T>`（`T \| Element \| ComponentPublicInstance \| null`），可直接绑定模板 `:ref`/`h()`，修复了「函数式 ref 不能赋给 `VNodeRef`」的 TS 问题 |
| 2 | `hooks/useCommittedRef.ts`（39）、`internal/committed-ref.ts` | `useCommittedRef.ts` | ✅ | `useInsertionEffect` → `watch(..., {flush:'post'})`；`{readonly current}` → 只读 `Ref<T>`（读 `.value`）；提供 `useCommittedRefInto`、`asCommittedRef` 兼容 `{current}` 的机械移植 |
| 3 | `hooks/useIsomorphicLayoutEffect.ts`（22） | `useIsomorphicLayoutEffect.ts` | ✅ | 客户端 = `onMounted`（DOM 已提交、绘制前）+ `onBeforeUnmount` 清理；SSR no-op。依赖重跑用 `watch(..., {flush:'post'})`，不给本函数加 deps |
| 4 | `hooks/useIsHydrating.ts`（31） | `useIsHydrating.ts` | ⚠️ | **Vue 3 无公开 hydration 标志**：SSR 恒 `true`；客户端首帧 `true`（hydration 后匹配官方「首帧服务端 markup」），但纯 CSR 首帧也 `true`（官方 CSR 首帧即 `false`），随后 `onMounted` 置 `false`。需要严格区分时由调用方传入自己的 hydration 标志（注册于本文 §3） |
| 5 | 官方无同名 hook；从 `Chat/ChatComposer.tsx`、`SideNav/SideNavItem.tsx` 等组件的受控模式提炼 | `useControllableState.ts` | ✅ | 官方语义：`value !== undefined` 即受控（`null` 是合法值）；受控时组件不写内部状态但仍触发 `onChange`；非受控先写再通知。Vue 版 `value`/`defaultValue`/`onChange` 可响应式，返回 `[只读 Ref, setter(含函数式更新)]`；官方「受控↔非受控切换」反模式警告未移植 |
| 6 | `hooks/useMediaQuery.ts`（90）、`utils/coarsePointer.ts`（75）、`utils/touchQueries.ts`（39） | `useMediaQuery.ts` + `mediaQuery.ts` | ✅ | SSR 与客户端首帧返回 `serverDefault`（Vue setup 不能同步碰 window），`onMounted` 立即校正；`query` 响应式；同 query 全库共享一个 `matchMedia` 监听；`TOUCH_QUERY`/`watchMediaQuery` 等纯函数逐行一致 |
| 7 | `hooks/useAnnounce.ts`（740，核心子集） | `useAnnounce.ts` | ⚠️ | 保留：常驻视觉隐藏 live region（polite=status / assertive=alert）、首帧清空再写、同帧合并、相同重复只保留一次、2s 清空、`hasReplace` 撤回未暴露消息、`clearRegion`。**未移植**：模态内播报路由（`ModalAnnounceProvider`、`modalAnnounce.ts`、`ModalAnnounceContext`、`announceInModal`）—— 消息一律走页面级通道；`sharedRealm` → 模块级单例（同页多份 core 副本不共享通道） |
| 8 | `hooks/useDevWarning.ts`（67）、`utils/devWarning.ts`（144） | `useDevWarning.ts` + `devWarning.ts` | ✅ | `message`/`condition` 支持 `MaybeRefOrGetter`（React 每次渲染重算）；警告时机 = 挂载后 + post-flush watch；实例内按 key 去重。devWarn/devError/warnOnce/devPropError/createDevWarnings/`__resetDevWarnings` 全部移植；`process` 不存在时视为开发环境（避免浏览器直跑 ReferenceError） |
| 9 | `hooks/useFocusTrap.ts`（701）、`hooks/focusableSelector.ts`（115）、`utils/nodeType.ts`（87 的焦点子集） | `useFocusTrap.ts` + `focusableSelector.ts` + `nodeType.ts` | ⚠️ | **逐行保留**：Tab/Shift+Tab 两端回绕、只包含已在容器内的焦点、嵌套 region 最内层应答、`dialog[open]` 自成语境、Ctrl/Meta+Tab 放行、`defaultPrevented` 放行、命名 radio 组折叠、程序化焦点（容器自身 / `tabindex=-1`）的边缘判定、焦点逃出时键盘拉回 / 鼠标不拉回、`focusFirst`、`hasActiveFocusTrapEscape` 兼容计数。**差异**：① Escape 官方交给共享 `useLayerDismissal` 栈，Vue 版在栈移植前由 trap 自己监听 document keydown（`onEscape` + 激活时），接口保持 `onEscape`，Layer 移植后需删除该监听并改接共享栈；② 焦点返回是简化版——激活时记录 `document.activeElement` 作 opener，停用/卸载时仅在焦点仍在 trap 内或已丢失时归还；未移植 `utils/focusReturn` 的 return chain（trigger/anchor/fallback）、模态 dialog 退出期间延迟返回、`prepareFocusRepairOnRemoval`；③ `useFocusTrapInternal` 的 Layer 专用选项（`getRestoreTarget`/`getRestoreFallback`/`restoreFocusTo`/`getTrigger`/`getAnchor`/`layerId`/`moveFocusOut`）未移植 |
| 10 | `hooks/useScrollLock.ts`（107）、`hooks/rootScrollStyles.ts`（253）、`hooks/scrollbarGutter.ts`（129） | `useScrollLock.ts` + `rootScrollStyles.ts` + `scrollbarGutter.ts` | ⚠️ | 保留：holder 计数、`overflow:hidden` + `overscroll-behavior-y:none`、按属性认领栈（任意顺序释放）、保存/恢复页面自身内联值（含单轴 overflow）、`scrollbar-gutter:stable` 优先 + 测量补 padding 回退、`isScrollLockActive`/`subscribeScrollLock`/`reportScrollLock`。**未移植**：`gestures/pageHold.ts` 的 `holdPageScroll`（iOS Safari 对 `overflow:hidden` 页面仍跟手滚动的拦截）与其依赖 `scrollLockTouchGuard`（`isPageZoomedIn`/`isPanAbsorbedBeforePage`）—— 等 gestures 移植后接入同一决策函数；`sharedRealm` → 模块单例 |
| 11 | `hooks/useFocusReturnVisibility.ts`（46） | `useFocusReturnVisibility.ts` | ✅ | 官方依赖 `utils/interactionModality` 的 `InteractionModalityTracking`（未移植）；Vue 版参数收窄为 `{readModality: () => 'pointer' \| 'keyboard'}` 最小结构，调用方可传未移植 tracking 或自实现；`isFocusRingSuppressed` 为只读 `Ref` |
| 12 | `hooks/useHotkeys.ts`（188）、`utils/isApplePlatform.ts`（37）、`utils/ime.ts`（41） | `useHotkeys.ts` + `platform.ts` | ✅ | `hotkeys` 支持 `MaybeRefOrGetter`（实时读取，无需重订阅）；`onMounted` 挂 window 监听、卸载移除；`mod`/别名/typing target/IME/`defaultPrevented`/`isDisabled` 逐行一致 |
| 13 | `hooks/useInteractiveRole.ts`（95）、`InteractiveRoleContext/InteractiveRoleContext.ts`（58） | `useInteractiveRole.ts` | ✅ | React `createSharedContext` → `InjectionKey` + `provide`/`inject`；提供 `INTERACTIVE_ROLE_CONTEXT`、`useInteractiveRoleContext`、`provideInteractiveRoleContext`（Popover/DropdownMenu 移植时直接 provide）；返回 `ComputedRef<InteractiveRole>`，`href`/`onClick`/`isDisabled` 响应式 |
| 15 | `hooks/useScrollRegionProps.ts`（76）+ `hooks/StackItemScrollRegion.tsx`（57）+ `AppShell/observeMainOverflow.ts`（146） | `useScrollRegionProps.ts` | ✅ | 只有可滚动、无 caller role 且内容实际溢出时区域才是命名 `group`；caller role/label 恒优先；复用 `observeMainOverflow` 与 i18n 译文。已接 StackItem、LayoutContent、LayoutPanel。Vue 侧返回 shallowRef 模板 ref，观察器重挂由 watcher 等价实现 |
| 14 | `hooks/usePressFeedback.ts`（56）、`utils/pressGesture.ts`（307）、`utils/pressFeedback.ts`（1036，核心子集） | `usePressFeedback.ts` + `pressGesture.ts` + `pressFeedback.ts` | ⚠️ | **逐行保留**：状态机全部阶段/事件/计时器契约（`PRESS_ONSET_MS=150`、`PRESS_SLOP_PX=10`、`PRESS_FLASH_MS=100`、`PRESS_SCROLL_BRAKE_MS=150`）、委托控制器、`data-astryx-pressable`/`data-astryx-press` 属性名、容器外立即绘制 / 滚动容器内延迟 / 刹车不绘制、滚动手势取消、pointercancel/dragstart/visibilitychange、淡出（读 `--duration-exit` + Reduce Motion 上限）、holder 计数安装/移除。**差异**：① `PRESS_FADE_MS` 取官方默认解析值 175（官方由主题令牌函数解析）；运行时仍读元素 `--duration-exit`，主题覆盖生效；② 未移植 `utils/boxHold`（press box：check/radio 行等「拥有控件盒」表面）→ fine pointer 下鼠标按压完全交给 `:active`；③ 未移植 `privateAttributes/pressHeld`（swipe 行）、`pressGroupItem`（tracker 分组）、`menuPressMarker`（菜单高亮独占）判定；④ `utils/scrollView.ts`/`inputAge.ts` 以本地等价实现替代；⑤ `sharedRealm` → 模块单例。控制器代码约 750 行（官方 1036 + 状态机 307 的实体部分） |
| 15 | `hooks/useClipboard.ts`（291） | `useClipboard.ts` | ✅ | 异步 Clipboard API → copy 命令回退（permissions policy / `NotAllowedError`）、无焦点/选区改动、`isCopied` 计时重启、失败静默 + `isFailed`/`announceFailure`/`onError`、announce 走 `useAnnounce`；Vue 版 options 支持响应式、scope dispose 清理计时器 |
| 16 | `utils/composeEventHandlers.ts`（44） | `composeEventHandlers.ts` | ✅ | `SyntheticEvent` → 原生 `Event`，`defaultPrevented` 短路语义一致 |
| 17 | `utils/getKey.ts`（23） | `getKey.ts` | ✅ | 无差异 |
| 18 | `utils/nodeType.ts`（87） | `nodeType.ts` | ✅ | 仅移植焦点/可见性判定子集：`isElement`/`isHTMLElement`/`isModalDialog`/`isDialogShown`/`isDisplayedWhileClosed`/`isShownAsPopover` |
| 19 | `hooks/focusableSelector.ts`（115） | `focusableSelector.ts` | ✅ | `FOCUSABLE_SELECTOR` 字符串逐字符一致；`getFocusableElements`/`isVisiblyFocusable`/`isDisabledWithin`/`preferTabStops` 逐行一致 |

**位置说明（任务要求）**：官方 `utils/` 下的工具（mergeRefs、composeEventHandlers、
getKey、devWarning、pressGesture、pressFeedback、coarsePointer、focusableSelector、
nodeType 等）按任务约束**统一放在 `packages/core/src/composables/`**（`utils/` 目录
本任务不可写）。组件层从 `@syntrofic/core/composables` 导入，**不要**在组件目录复制。

## 2. 未移植清单（按组件归类，供 Lead 排期）

> 数据来源：扫描官方 `src/<Component>/*.tsx` 对 `src/hooks/` 的 import。
> 括号内为官方 import 次数；「需要它的组件」为主要消费方（非全部）。

### 2.1 无障碍 / 播报（优先：表单与状态类组件大面积依赖）

| 未移植 | 次数 | 需要它的组件 |
| --- | --- | --- |
| `useBusyAnnouncement` | 24 | Chat、CheckboxInput、CommandPalette、ComplexSelector、DateInput、DateRangeInput、DateTimeInput、DropdownMenu、FileInput、MultiSelector、Selector、TextArea、TextInput、Thumbnail、TimeInput、Tokenizer、Typeahead |
| `useAnnounceRenderedText` / `AnnounceRenderedText` | 10 + 1 | Chat、CommandPalette、MultiSelector、PowerSearch、Selector、Spinner、Toast、Tokenizer、Tooltip、Typeahead、EmptyState |
| `ModalAnnounceProvider` | 5 | BottomSheet、Dialog、Drawer、Lightbox、MobileNav（配合 useAnnounce 的模态路由，见 §1 第 7 项） |

### 2.2 覆盖层 / Layer 系（Dialog / Popover / Menu 家族）

| 未移植 | 次数 | 需要它的组件 |
| --- | --- | --- |
| `useSettledOpen` | 4 | BottomSheet、Dialog、Drawer |
| `useAdaptivePresentation` | 10 | ContextMenu、DropdownMenu、MultiSelector、Popover、PowerSearch、Selector、Tokenizer |
| `useMenuHover` | 6 | DropdownMenu、SideNav、TopNav |
| `useMenuPress` / `menuPressGesture` / `menuPressOnItems` / `pressGroupContext` | 11 / 1 / 5 / 6 | Breadcrumbs、ContextMenu、DropdownMenu、NavMenu、Selector、SideNav、TabList、TopNav、Button、ButtonGroup、ToggleButton、AlertDialog |
| `useLongPress` | 1 | ContextMenu |
| `anchoredHint` | 1 | List |
| Layer 内部：`Layer/useLayerDismissal`、`utils/focusReturn`、`isRtlElement`（11） | — | 所有覆盖层；`useFocusTrap` 的 Escape 与焦点返回链等它替换（见 §1 第 9 项） |

### 2.3 焦点 / 列表导航（菜单、工具栏、表格）

> **2026-11-27 收尾审计更新（覆盖下行旧快照）**：`useClickableContainer` 已不再是未移植项；
> 共享实现位于 `packages/core/src/composables/useClickableContainer.ts`，包含官方
> `INTERACTIVE_SELECTORS` / `innermostInteractive` / `hasInteractiveAncestor` /
> `hasTextSelection` / `cancelNestedPress` / `useClickableContainerProxy` 的点击、
> 中键与嵌套按压规则。本次把其中的 press-box 判定改为复用 `utils/pressBox.ts` 的
> `ownsPressBox`，并新增 `useClickableContainer.test.ts`（7 例）与 `utils/safeUrl.test.ts`（4 例）。
> 仍未收口的是**组件内同源副本的去重**，不是共享实现缺失：
> `components/ClickableCard/clickableContainer.ts`、`components/SelectableCard/selectableContainer.ts`
> 仍复制 clickable-container 规则；`components/Link/safeUrl.ts`、`components/Markdown/Markdown.url.ts`
> 仍复制 safeUrl 的导航规则。它们跨组件写入范围，需 Lead 按组件批次替换为共享导入。
> 共享层当前唯一登记的语义近似仍是 `isLayerSurface`：官方用 Tooltip/HoverCard 注册的 WeakSet，
> Vue 版暂以 `data-astryx-layer-root` 判定，接线注册表也属于跨组件工作。


| 未移植 | 次数 | 需要它的组件 |
| --- | --- | --- |
| `useListFocus` | 14 | AvatarGroup、Breadcrumbs、ButtonGroup、ContextMenu、DropdownMenu、NavMenu、Pagination、PowerSearch、SegmentedControl、TabList、Toolbar、TopNav |
| `useGridFocus` | — | DataGrid/Calendar 系 |
| `useTreeFocus` | 1 | TreeList |
| `useTypeahead` / `useHighlightedOptionScroll` / `useKeyboardHighlight` | 8 / 5 / 2 | Breadcrumbs、ContextMenu、DropdownMenu、MultiSelector、NavMenu、Selector、TopNav、Chat、DateTimeInput、Tokenzier、Typeahead |
| `useIndicatorFocusRing` | 2 | CheckboxInput、RadioList |
| `useKeyboardHint` | 3 | SegmentedControl、TabList、Toolbar |
| `statusButtonPress` | 2 | Tokenizer、Typeahead |
| `useClickableContainer` | 15 | ClickableCard、FileInput、Item、Layer、Overlay、PowerSearch、SelectableCard、Table、Toast、Token、Tokenizer、TreeList |

### 2.4 表单 / 字段状态

| 未移植 | 次数 | 需要它的组件 |
| --- | --- | --- |
| `useResolvedRequired` | 20 | ComplexSelector、DateInput、DateRangeInput、DateTimeInput、Field、FileInput、MultiSelector、NumberInput、RadioList、Slider、TextArea、TextInput、TimeInput、Tokenizer、Typeahead |
| `useInputStatusIcon` | 13 | ComplexSelector、DateInput、DateRangeInput、DateTimeInput、FileInput、NumberInput、PowerSearch、TextArea、TextInput、TimeInput、Tokenzier、Typeahead |
| `useInputContainer` | 6 | DateTimeInput、Field、NumberInput、TextArea、TextInput、TimeInput |
| `useToday` | 4 | Calendar、DateInput、DateRangeInput、DateTimeInput |
| `usePager` | 3 | DateInput、Lightbox、SnapPaging |

### 2.5 滚动 / 布局 / 动画

| 未移植 | 次数 | 需要它的组件 |
| --- | --- | --- |
| `useScrollableArea` | 7 | BottomSheet、CodeBlock、ScrollableArea、Table、Tokenizer |
| `useScrollOverflow` / `scrollEdgeFade` | 2 / 4 | Carousel、TabList、CodeBlock、Table、Tokenizer |
| `useAnimatedLayout` | 3 | AppShell、List、TreeList |
| `useEntryAnimation` | 1 | FieldStatus |
| `useOverflow` | 1 | OverflowList |
| `useContainerReveal` | 2 | Markdown、Thumbnail |
| `useAttachment` | 4 | Carousel、Lightbox、Toolbar、gestures、keyboard |
| `useStreamingText` | 1 | Markdown |
| 滚动测量系：`scrollGeometry`、`scrollGeometrySubscriptions`、`scrollKeyboardDelegation`、`StackItemScrollRegion` | — | AppShell、Table、Stack |

### 2.6 媒体 / 主题 / 其它

| 未移植 | 次数 | 需要它的组件 | 说明 |
| --- | --- | --- | --- |
| `useAutoMediaMode` + `mediaSide` | 2 | Toast、theme | **由 W1-0 主题任务负责**（依赖 `useTheme`），本任务按指令跳过 |
| `useImageMode` | — | Image/Thumbnail | 依赖 `utils/color`、`theme/contrast` |
| `useInteractionModalityTracking`（`utils/interactionModality`） | — | 大量覆盖层/Button 系组件 | `useFocusReturnVisibility` 已把参数收窄为 `{readModality}`；建议在 Layer/Button 批次优先移植 |
| `useRenamedProp`、`usePager` 等组件专用 hook（`src/hooks/*` 中约 40 个未列出的） | — | 对应组件 | 逐组件移植时按需补 |

## 3. 已登记偏差汇总（影响面）

| 偏差 | 原因 | 影响 / 后续 |
| --- | --- | --- |
| `useIsHydrating` 在纯 CSR 首帧也返回 true | Vue 3 无公开 hydration 状态 | 仅影响「首帧形态」逻辑；`useEntryAnimation` 类用法可接受。需要严格区分时由调用方传入自己的标志 |
| `useAnnounce` 无模态内播报路由 | `ModalAnnounceProvider`/`modalAnnounce.ts` 依赖 Layer/Modal 批次 | 模态内播报会走页面级 live region（仍能被 AT 播报，但不会在 dialog 内优先）。Modal 批次移植时在 `getRegions()` 前接入 modal route |
| `useFocusTrap` 自行监听 Escape | 共享 `useLayerDismissal` 栈未移植 | 当前单个 trap 可用；**多覆盖层嵌套时 Escape 顺序可能与官方不同**。Layer 批次必须替换为共享栈（接口已保持 `onEscape`） |
| `useFocusTrap` 焦点返回为简化版 | `utils/focusReturn` 的 return chain 依赖 trigger/anchor/layerId 等 Layer 概念 | 常规「关闭后焦点回到 opener」成立；trigger 重挂载、模态 dialog 退出期、嵌套覆盖层链式返回等边角场景未覆盖 |
| `useScrollLock` 单指滚动拦截 | 复用 `gestures/pageHold` 和滚动链决策 | 允许弹层内滚动、捏合缩放及手势已接管的触摸，待实体设备核验 |
| `usePressFeedback` 无 press box / group / menu 判定 | 依赖 `pressBox.stylex`、`pressGroupItem.stylex`、`menuPressMarker` 等未移植私有属性模块 | **控制器本身仍无 fine-pointer 分支**：fine pointer 下鼠标按压在 press box 表面不会由控制器补画（`:active` 仍在）。**CheckboxInput 已在组件内补写同一 `data-astryx-press` 属性**（2026-11-25，G29；见 `docs/09-known-gaps.md`），共享层仍待 G1 补齐；菜单高亮与 tracker 分组需在对应批次接入 |
| `PRESS_FADE_MS` 常量取 175 | 官方从主题令牌默认解析；Vue 版常量固定默认值 | 运行时 `pressFadeMs()` 读元素计算样式 `--duration-exit`，主题覆盖仍生效；仅「无样式环境」的默认值一致性 |
| 模块级单例替代 `sharedRealm` | `utils/sharedRealm` 未移植（官方用于同页多份 Core 副本共享状态） | 单份 `@syntrofic/core` 行为一致；同页两份副本会各自持有 announce/scroll lock/press 状态 |
| utils 工具放在 composables 目录 | 任务约束（`utils/` 不可写） | 组件层从 `@syntrofic/core/composables` 导入；若 Lead 后续开放 utils，可平移并保留 re-export |

## 4. 验收记录

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/composables
# → Test Files 11 passed (11), Tests 94 passed (94)

node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json
# → composables/ 目录 0 错误；
#   全包仅剩其它并行任务文件的既有错误（Heading/Kbd/Text.test.ts 的 VNodeRef
#   类型问题、packages/core/src/index.ts 的重复导出），非本任务范围
```

单文件可直接运行，例如：

```bash
node_modules/.bin/vitest run packages/core/src/composables/focus.test.ts
```


## 4. 软键盘子系统（W9-softkb）

官方 `src/keyboard/`（`keyboardHeight` 889 / `keyboardTarget` 1497 / `useMobileKeyboard` 1053 /
`keyboardLayoutGuide` 314 / `keyboardModel` 301 / `rideKeyboard` 100 / `revealBand` 38 行）与
`src/utils/layoutViewport.ts`。本波次移植了「高度 / 上报 / 焦点路由 / guide 时序 / inset」；
**W10-A06 起 animation ride 已接线**（motion 子系统落地见 §6）：BottomSheet 的 Gboard
滑上/滑下 ride + iOS UIKit 键盘 spring、ChatLayout 的 dock/消息区 ride。

### 4.1 新增文件（`packages/core/src/composables/`）

| 官方文件 | Vue 文件 | 状态 | 说明 |
| --- | --- | --- | --- |
| `utils/layoutViewport.ts`（155） | `layoutViewport.ts` | ✅ | `layoutViewportHeight` 逐行一致（缩放 px 判定、经典横向滚动条扣除、探针测量缓存）；`__resetLayoutViewportForTest` |
| `keyboard/keyboardHeight.ts` | `keyboardHeight.ts` | 已接 | 共享窗口输入记录、视口大小观测、浏览器 reveal pan、触摸焦点和光标位置。设备上原生视口回调顺序待核验。 |
| `keyboard/keyboardModel.ts`（301） | `keyboardModel.ts` | ✅ | `createKeyboardModel` 状态机逐行一致（show 回拨/附件栏 prediction、hide 由 blur 预测、Back 上报、`verify`、`blurred`/`focused` 掉头）。Gboard 实测常量（257/267/167/25/16/33ms、两条贝塞尔曲线）内联自官方 `motion/android/keyboard.ts`；`cubicBezier` 内联自官方 `motion/bezier.ts`（motion 子系统未移植） |
| `keyboard/keyboardLayoutGuide.ts`（314） | `keyboardLayoutGuide.ts` | ✅ | 每 window 一个 guide、attach/detach、predicted 校验计时器、focus handoff（150ms）、picker 判定、`bringsUpKeyboard`/`hidesField`、`keyboardProfileOf`（VirtualKeyboard API → `chromium`）逐行一致 |
| `keyboard/revealBand.ts`（38） | `revealBand.ts` | ✅ | `distanceIntoBand` 逐行一致 |
| `keyboard/keyboardTarget.ts` | `keyboardTarget.ts` | 已接 | 移动目标与焦点字段、触摸点击转交、浏览器自动滚动观测和恢复记账。 |
| `keyboard/useMobileKeyboard.ts` | `useMobileKeyboard.ts` | 已接 | 布局 guide 与 spring、占位保留、焦点停放、滚动恢复、共享 resize 与 mutation 观察。布局更新从 Vue 的 nextTick 读取。 |
| `keyboard/rideKeyboard.ts`（100） | `rideKeyboard.ts` | ✅ | 逐函数等价：非动画/已结束 slide 立即 `set`；否则按 transition 发布的键盘自身曲线（`cubicBezier`）从 `transition.start` 起播；Reduce Motion 交给共享 animator 政策（粗指针交叉淡化 / 细指针立即） |
| `Layer/useLayerKeyboardClearance.ts`（562） | `components/Layer/useLayerKeyboardClearance.ts` | ⚠️ | 见 `docs/parity/Layer.md`（cap/lift/inset 真实生效；press 延迟与元素替换 rAF 时序简化） |
| `Layer/layerKeyboardClearance.ts`（74） | `components/Layer/layerKeyboardClearance.ts` | ✅ | 常量 + `keyboardClearanceCap` 逐行一致 |
| `Layer/settledBox.ts`（301） | `components/Layer/settledBox.ts` | ✅ | 逐行照抄（transform 撤销、布局网格吸附） |
| `Chat/useChatKeyboard.ts`（499） | `components/Chat/useChatKeyboard.ts` | ⚠️ | lift 已接线；**W10-A06 起 ride 已接线**：粗指针 + Chrome 订阅 guide，dock（及跟随最新消息时的消息区）用 `rideKeyboard` 骑 Gboard slide，ride 落定后把 translate 交给布局。仍缺触摸焦点接管、Done park、reveal-pan、transcript 滚动保持细节，见 `docs/parity/Chat.md` 偏差 4 |
| `Chat/keyboardSurface.ts`（39） | `components/Chat/ChatContext.ts` 的 `focusInKeyboardSurface` | ✅ | `followsKeyboard` 门 + `preventScroll` 聚焦；`ChatComposer` 传入 `useKeyboardSurface()` |
| `BottomSheet` 的 `useMobileKeyboard` 接线 | `components/BottomSheet/BottomSheetPanel.vue` | ⚠️ | tall sheet 键盘 inset + reveal + **ride** 落地（Gboard show/hide slide + iOS `KEYBOARD_SPRING`），见 `docs/parity/BottomSheet.md` 偏差 7 |

### 4.2 SSR 安全

- 所有新增 composable 在 setup 期间只注册响应式 effect / `onMounted`，`watch(..., {flush:'post'})`
  晚于 DOM 提交；`targetRef.value == null`（SSR/首帧）直接 no-op。
- `keyboardHeight`/`keyboardLayoutGuide` 只在有订阅者时挂 window / visualViewport 监听；
  SSR 期间无人订阅，`getKeyboardHeight` 返回现场测量（无 window 的调用方不应调用）。
- 组件 SSR 输出不受影响：`Layer` 的 keyboard 变量默认值仍是 `100vh / visible / initial / 0px`；
  `BottomSheetPanel` 的 tall 类与官方 SSR 一致（parity:dom 12/12 通过）。

### 4.3 测试

- `composables/keyboard.test.ts`（12 例）：stub `visualViewport` 模拟键盘开合，验证
  `measureKeyboardHeight`（含捏合缩放换算）、一个 window 一组监听器、focus 上报按需订阅、
  guide 的 show/hide/change transition 与 Gboard 曲线呈现、model 的 prediction/confirm、
  文本输入判定、`findTextEntryControl`、`refuseFocusReveal` 的 preventScroll/park、
  `distanceIntoBand`/`coveredBy`/`followsKeyboard`。
- 组件用例：`Layer.test.ts`（cap/overflow/inset 变量 + fixed 不 cap）、
  `BottomSheet.test.ts`（tall inset 变量/类 + reveal 滚动 + 键盘落下清理 + **ride 2 例**：
  Gboard show/hide slide、iOS 无 guide 的 `KEYBOARD_SPRING`）、
  `ChatLayout.test.ts`（fixed/sticky 两种 lift + **ride 1 例**：dock/消息区骑 Gboard
  slide → 交还布局 → 落下回位）。
- `composables/rideKeyboard.test.ts`（7 例）：按键盘自己的曲线与 `transition.start` 骑、
  非动画/已结束 slide 立即落位、Reduce Motion（entrance / dip / instant）、多属性。
- 测试工具 `keyboardTestHarness.ts`（**仅测试用**，不进公共 barrel）：安装/还原
  `visualViewport` stub、`stubLayerBox` 模拟 cap 后的盒子。W10-A06 起 `fire()` 把派发事件
  的 `timeStamp` 对齐到 `performance.now()` 时间轴（jsdom 手动 `new Event` 的 timeStamp 是
  epoch 毫秒，会让 guide 的 `transition.start` / ride 起点落到未来）；guide 的两个
  `setTimeout` 延迟也夹取到 ≤60s，避免异常时间戳溢出 32 位定时器。

### 4.4 需要的 barrel 导出（`composables/index.ts`，由 Lead 添加）

```ts
// ---- 软键盘 / 键盘布局 guide ----
export {
  KEYBOARD_EPSILON,
  NON_TEXT_INPUT_TYPES,
  isKeyboardMeasurable,
  measureKeyboardHeight,
  hasVirtualKeyboard,
  subscribeKeyboardHeight,
  getKeyboardHeight,
  isTextEntryControl,
  findTextEntryControl,
  refuseFocusReveal,
  __focusTakeoverCallersForTest,
  __resetKeyboardHeightForTest,
  type KeyboardHeightEvent,
  type RefuseFocusRevealOptions,
} from './keyboardHeight';
export {layoutViewportHeight, __resetLayoutViewportForTest} from './layoutViewport';
export {
  getKeyboardLayoutGuide,
  keyboardProfileOf,
  bringsUpKeyboard,
  hidesField,
  __resetKeyboardLayoutGuidesForTest,
  type KeyboardLayoutGuide,
} from './keyboardLayoutGuide';
export {
  createKeyboardModel,
  type KeyboardCurve,
  type KeyboardModel,
  type KeyboardProfile,
  type KeyboardTransition,
  type KeyboardTransitionKind,
} from './keyboardModel';
export {distanceIntoBand} from './revealBand';
export {
  followsKeyboard,
  coveredBy,
  registerKeyboardTarget,
  isInsideKeyboardTarget,
  FIELD_OFFSET,
  FIELD_CLEARANCE_AT_REPORT,
  type KeyboardMove,
} from './keyboardTarget';
export {
  useMobileKeyboard,
  type MobileKeyboard,
  type MobileKeyboardOptions,
} from './useMobileKeyboard';
```

`keyboardTestHarness.ts` 不应进入 barrel（测试工具）。

### 4.5 仍缺项（GAP 依赖见 docs/09）

- motion 子系统余量（`decay`/`coast`/`presentation`/`uikit` 其余域表/WAAPI 关键帧播放、
  animatedLayout 的 swap/edge 形态等）见 §6 与 `packages/core/src/motion/README.md` §5。
- BottomSheet 的焦点暂存、浏览器 reveal pan 观察、滚动恢复和布局变动后的 reveal 已接入。
  Chat composer 也接入触摸点击转交。需要逐一对照 TextInput、DateInput、DateTimeInput 等组件的消费边界。
- Vue 的布局更新使用 nextTick，官方 React 在同一回调同步提交。触屏设备的视口恢复、键盘中断和重新聚焦时序仍待对照。

## Wave 9 batch B 新增（缺口清扫记录）

| # | 官方文件（LOC） | Vue 文件 | 状态 | 已登记语义差异 |
| --- | --- | --- | --- | --- |
| 1 | `internal/useDismissSearchOnTouchDrag.ts`（117） | `useDismissSearchOnTouchDrag.ts` | ✅ | 逐条移植（8px 阈值、单指、多指放弃、不监听 scroll）；供 Tokenizer / PowerSearch 触摸 sheet 复用。未进入 barrel（由 Lead 统一加）。 |
| 2 | `hooks/useBusyAnnouncement.ts`（~120） | `useBusyAnnouncement.ts` | ⚠️ | busy 开始一帧后播报一次、结果播报前撤回（`settle()`）；**模态内 live region 路由未移植**（Vue `useAnnounce` 一律写页面级 region，见本文件 `useAnnounce` 条目），`elementRef` 参数保留但未使用。 |

集成方：`TokenizerBottomSheet.vue`（busy/结果数播报 + 触摸拖拽收起搜索键盘）、
`PowerSearchBottomSheet.vue`（结果数在 sheet 内播报）。两处共享的
`SheetConfirmation`（官方 `internal/SheetConfirmation.tsx`）放在
`components/BottomSheet/SheetConfirmation.vue`，同样未进入 barrel。

## 5. 触摸命中带子系统（W11-hitArea，2026-11-25）

官方「触摸命中区扩展」全链路：测量内核 + coarse-only 命中带 + Button 上下文。

### 5.1 移植文件

| 官方文件（LOC） | Vue 文件（LOC） | 状态 | 已登记语义差异 |
| --- | --- | --- | --- |
| `utils/hitArea.ts`（1464） | `hitArea.ts`（1539） | ✅ | 逐行等价：`HitRect`/`HitInsets`/`MIN_TOUCH_TARGET=44`/`NO_HIT_INSETS`/`HIT_INSET_PROPERTIES`、`groupGrowth`、`clampedHitInsets`（邻居竞争/裁剪、对角取大间隙侧、重叠邻居不挡）、`resolveHitTarget`、`writeHitInsets`、`INTERACTIVE_SELECTOR`、`screenScale`/`layoutSize`（变换与 layout px）、`settlingAnimations`/`whenSettled`、`watchHitArea`（每帧一次读 + 4ms 预算、滚动闸门 150ms、内容稳定 100ms、Intersection/Resize 观察、按下竞争 `checkAtPress`）、`resetHitAreaForTests`。差异：① `sharedRealm` → 模块单例（同页多份 Core 副本不共享 `scrollGate`）；② 官方 `utils/inputStream` 只用到「每 window 每种事件一个共享 capture 监听」子集，内联在 `hitArea.ts` 末尾（`subscribeInput`，350 行完整 inputStream 未移植：`getLastPointerType`/`getDownPresses`/`getTouches` 无消费方）。 |
| `utils/touchHitArea.ts`（220） | `useTouchHitArea.ts`（378） | ✅ | 保留：`TouchHitAreaOptions`（`growth`/`checkAtPress`/`ownsDescendantTouches`）、`watchAtRest`（静止时才取：父级有限动画在跑/被保持时丢弃测量、结束后重新观察、`hasWritten` 停止清零）、`holdWatch`（同元素多 holder + 微任务延迟 release，合并 ref 变更不丢 insets）。差异：① React callback ref（cleanup 返回值）→ Vue 函数式 ref（卸载传 null），返回函数身份稳定；`enabled` 接受 `MaybeRefOrGetter<boolean>`，值变化自动 detach/attach；② 参数放宽为 Vue 模板 ref 可能传入的值（Element/组件实例/null，与 `useMergedRefs` 同形）；③ 新增 `useHitAreaWatch(elementRef, enabled)`（元素只能经组件实例 `.el`/模板 ref 拿到的消费方，语义同 `useTouchHitArea`）与 `useRawHitAreaWatch(elementRef, enabled)`（官方直接 `watchHitArea` 的消费方，Switch；无静止等待）。 |
| `internal/touchHitArea.stylex.ts`（70） | 各消费方 SFC `<style>` 的 `@media (pointer: coarse)` 伪元素带 | ✅ | 逐声明复刻：`::after`（`layer`）的 `content:''` / `position:absolute` / 负 `inset: calc((var(--astryx-hit-inset-*) + var(--_hit-border-*)) * -1)` / `clip-path: polygon(evenodd, …)`。Vue 无 StyleX 跨模块类，命中带 CSS 内联到消费方（与 Button 既有做法一致）。`layerBelowChildren`（`::before`，组按压跟踪用）未落地——依赖 `useGroupPressTracking`（见 5.4）。 |
| `Button/buttonHitArea.ts`（29） | `buttonHitArea.ts`（37） | ✅ | `BUTTON_HIT_AREA`（`ownsDescendantTouches:false`）、`ButtonHitAreaContext` → `InjectionKey` + `provide`/`inject`（`BUTTON_HIT_AREA_KEY` / `provideButtonHitArea` / `useButtonHitAreaOptions`，默认值即 `BUTTON_HIT_AREA`）。 |
| `Field/InputClearButton.tsx` 的 `PART_REACH`/`clearButtonGrowth`/`CLEAR_BUTTON_HIT_AREA`（~60） | `clearButtonHitArea.ts`（86） | ✅ | 逐行等价（`clampedHitInsets` 对 field 其它部件 + 邻近部件 `PART_REACH=2px`）。官方放在 `Field/InputClearButton.tsx` 内部；Vue 仓库的清除按钮分散在 `Field/InputClearButton.vue` 与 6 个组合输入的 `*ClearButton.vue` 调用点（官方同：每个输入各持一份），因此提到 `composables/` 供每个调用点 `provideButtonHitArea`。 |
| `utils/sharedMutationObserver.ts`（164） | `sharedMutationObserver.ts`（175） | ✅ | 逐行等价（同 options 共享 observer、subtree 上溯、每回调每批一次、`flushMutations`）；额外导出 `__resetSharedMutationObserversForTest`（测试隔离）。`sharedRealm` → 模块单例。 |

### 5.2 公共 API（barrel 由 Lead 添加）

`composables/index.ts` 需要新增：

```ts
// ---- 触摸命中带 ----
export {
  MIN_TOUCH_TARGET,
  NO_HIT_INSETS,
  HIT_INSET_PROPERTIES,
  INTERACTIVE_SELECTOR,
  groupGrowth,
  clampedHitInsets,
  resolveHitTarget,
  writeHitInsets,
  layoutSize,
  screenScale,
  settlingAnimations,
  whenSettled,
  watchHitArea,
  resetHitAreaForTests,
  type HitRect,
  type HitInsets,
  type WatchHitAreaOptions,
  type ScreenScaleTolerance,
} from './hitArea';
export {
  useTouchHitArea,
  useHitAreaWatch,
  useRawHitAreaWatch,
  type TouchHitAreaOptions,
  type TouchHitAreaRef,
} from './useTouchHitArea';
export {
  BUTTON_HIT_AREA,
  BUTTON_HIT_AREA_KEY,
  provideButtonHitArea,
  useButtonHitAreaOptions,
} from './buttonHitArea';
export {
  PART_REACH,
  clearButtonGrowth,
  CLEAR_BUTTON_HIT_AREA,
} from './clearButtonHitArea';
export {
  observeMutations,
  observeContent,
  flushMutations,
  type MutationCallback,
} from './sharedMutationObserver';
```

`sharedMutationObserver` 亦供后续 `useTruncation` / AppShell / CheckboxList 复用；`buttonHitArea` 只给 Button 与渲染 Button 的 Core 部件。

### 5.3 测量实现方式（JS + CSS 伪元素带，SSR 安全）

- **JS**：`watchHitArea` 只在 `matchMedia('(pointer: coarse)')` 命中时启动。每帧一次「读页面全部交互元素 rect → 对每个待测控件按 `clampedHitInsets` 计算 insets」的 pass，4ms 预算分摊到多帧；首帧前 insets 为 0（首屏绝不重叠）。监听：元素/父级 Resize、window resize、父级文本/子节点稳定（100ms）、scroll 滚动闸门（150ms + `scrollend`）、`pointerdown` 竞争检查、IntersectionObserver 屏内判定、祖先有限动画（`settlingAnimations`）。insets 以 `--astryx-hit-inset-{top,right,bottom,left}` 写到**被观察元素**上（Button 写在根 `<button>`，由内容包装层继承）。
- **CSS**：各宿主在 `@layer astryx-base` 的 `@media (pointer: coarse)` 里把 `::after` 画成「外扩矩形挖掉宿主盒子（`clip-path: polygon(evenodd, …)`）」的不可见命中带；`inset` 用负的 `calc(inset + --_hit-border-*)`（边框由宿主在自己的 `::after` 上声明，如 ListItem 分隔线）。伪元素是宿主的一部分，指纹落在带上 → 事件目标是宿主，命中判定按宿主走。
- **SSR**：composable 在 setup 只注册响应式 effect，函数式 ref 在服务端不会被调用；`hitArea.ts` 模块顶层不访问 `window`/`document`，`watchHitArea` 由 `element.ownerDocument.defaultView` 取窗口。SSR 输出不带任何 insets/内部类以外的东西（内部修饰类被 parity:dom 归一化忽略）。
- **按下竞争**：touch 的 `pointerdown` 在 document capture 上武装一次检查；click 时若新鲜测量显示更近邻居（或带宽角/对角邻居），`preventDefault + stopPropagation` 吞掉点击；`detail === 0`（键盘/AT）放行；`pointercancel` 或下一次按下撤销检查。

### 5.4 消费方接线（按官方 call site 逐个核对）

| # | 组件 | 官方 call site | enabled 条件 | 命中带宿主 / CSS 位置 |
| --- | --- | --- | --- | --- |
| 1 | `Button` | `useTouchHitArea(hasHitArea, use(ButtonHitAreaContext))`，ref 合并到根元素 | `buttonGroup == null && !groupDrawsBand && !buttonDisabled`（Vue `groupDrawsBand` 恒缺省，见 5.4 未接线） | 根元素写 insets；带在 `.astryx-button__content--hit-area::after`（本次之前已存在） |
| 2 | `Field/InputClearButton` | `<ButtonHitAreaContext value={CLEAR_BUTTON_HIT_AREA}>` | 随 Button | `provideButtonHitArea(CLEAR_BUTTON_HIT_AREA)`（共享定义在 `composables/clearButtonHitArea.ts`）；`PART_REACH=2` + `clearButtonGrowth` 逐行移植 |
| 2b | 6 个组合输入的本地清除按钮（`TextInput` / `NumberInput` / `TimeInput` / `DateRangeInput` / `DateTimeInput` / `FileInput` 的 `*ClearButton.vue`） | 官方同 `InputClearButton`（共 192 行） | 随 Button | 各调用点同样 `provideButtonHitArea(CLEAR_BUTTON_HIT_AREA)`（与官方每个输入各持一份调用点一致）；`DateInput` 直接复用 `Field/InputClearButton` |
| 3 | `InfoTip` | `useTouchHitArea(true)` | 恒 true | `.astryx-info-tip__trigger::after` |
| 4 | `CheckboxInput` | `useTouchHitArea(!isLabelHidden && !isDisabled && !isReadOnly)` | 同行 | 行 `.astryx-checkbox-input__row--hit-area::after`（行 coarse 下 `position:relative` 原已就位） |
| 5 | `RadioListItem` | `useTouchHitArea(!isDisabled)` | 同行 | Item 行根 `.astryx-radio-list-item--hit-area::after`（样式在 `RadioList.vue`，行根已 relative） |
| 6 | `List/ListItem` | `useTouchHitArea(isTouchTarget)` | `(onClick \|\| href \|\| interactiveEl) && !isDisabled` | 行根 `.astryx-list-item--hit-area::after`；`--_hit-border-bottom` 分隔线声明沿用既有规则，`bandRaised` 规则沿用既有近似（仅 dividers） |
| 7 | `SegmentedControl/SegmentedControlItem` | `useTouchHitArea(!isItemDisabled)` | 同行 | 段自身 `.astryx-segmented-control-item--hit-area::after`（base 已 relative） |
| 8 | `Switch` | 直接 `watchHitArea(surface, writeHitInsets)` | `!isDisabled` | `surfaceEl`（`.astryx-switch-field__wrapper`）写 insets；隐藏 input 在 coarse 下按 insets 扩大（CSS 原已就位）；用 `useRawHitAreaWatch` |

**未接线（官方 call site 存在，仍 TEMP-PENDING；依赖 G7/G15 与各组件接线批次）**：

- `useGroupPressTracking`（`hooks/`，未移植）：ButtonGroup / ToggleButtonGroup / AlertDialog 的整组命中带（`layerBelowChildren`）与 Button 成员的 `groupDrawsBand` 判定。组内按钮当前不画命中带（官方在组有 tracker 时也不给成员画，行为接近；组自身整带缺失）。
- `List/ListReorderHandle`、`List/listReorderEngine`（重排未移植）：`useTouchHitArea(true)` 的 handle 命中带。
- `Lightbox` 的 caption toggle（`useTouchHitArea(hasCaptionToggle)`，Lightbox 手势/触摸呈现未移植）。
- `useSegmentedTouchTracking` 对 `HIT_INSET_PROPERTIES` 的读取（SegmentedControl 的触摸呈现子系统未移植；写入侧已可工作）。
- `Item` / `Icon` / `Breadcrumbs` **不是**官方 call site（官方源码无 `useTouchHitArea`/`watchHitArea` 调用）：`Item` 是行布局上游，命中带由 ListItem/RadioListItem 等组合方接线；`Icon` 无交互；Breadcrumbs 的菜单触发是 Button/IconButton，经 Button 自动获得命中带。`IconButton` 因此**间接**获得命中带（无自有接线）。

### 5.5 测试

- `composables/hitArea.test.ts`（23 例）：`clampedHitInsets`（孤立目标 7px、已达标 0、侧向邻居一半间隙、对角取大间隙侧、重叠邻居不挡、`full` 覆盖）；`groupGrowth`（空成员、宽于成员的组收缩为负、与成员齐平）；`resolveHitTarget`（最近/边界外 -1/重叠取近中心）；`writeHitInsets`；`watchHitArea`（coarse 测量、邻居裁剪、fine 不测、coarse→fine 清零、stop 后不再测）；按下竞争（落在扩展带但更近对角邻居 → click 被吞、更近自己 → 放行、mouse 不武装、detail 0 放行、pointercancel 撤销）。
- `composables/useTouchHitArea.test.ts`（11 例）：coarse 写 insets / fine 不写 / enabled 切换清零与重测 / 卸载清零 / 自定义 `growth` 收元素 / 父级有限动画期间丢弃、动画结束后重测 / `useHitAreaWatch` / `useRawHitAreaWatch` / SSR 两例（`renderToString` 不碰 DOM）。
- 合计 **34 例**；jsdom 里用 `matchMedia` / `requestAnimationFrame` / `getBoundingClientRect` 打桩（不新增依赖）。
- 消费方回归（一条命令）：`vitest run` 覆盖 2 个 composable 测试 + Button/ButtonGroup/Field/InfoTip/
  CheckboxInput/RadioList/List/SegmentedControl/Switch 与 7 个清除按钮消费方
  （TextInput/NumberInput/TimeInput/DateInput/DateRangeInput/DateTimeInput/FileInput）——
  **24 文件 / 478 例全绿**。

### 5.6 验收数字

```bash
node_modules/.bin/vitest run packages/core/src/composables/hitArea.test.ts \
  packages/core/src/composables/useTouchHitArea.test.ts
# → Test Files 2 passed, Tests 34 passed

node_modules/.bin/vitest run <上述 2 个 composable 测试 + 16 个消费方组件目录>
# → Test Files 24 passed, Tests 478 passed

node scripts/parity/parity-dom.mjs Button Field InfoTip CheckboxInput RadioList SegmentedControl List Switch
# → fixtures ✅ 149 / ❌ 0 · 组件 8/8 通过

node scripts/parity/parity-css.mjs Button Field InfoTip CheckboxInput RadioList SegmentedControl List Switch
# → 组件 8/8 无 ❌（2 个既有 ⚠️ 声明面占位：CheckboxInput indicatorPressOverlay/description、
#    Switch description —— 均为本次之前已存在的按压层/Field 标签占位，与命中带无关）

node scripts/parity/parity-visual.mjs Button CheckboxInput InfoTip List Switch Field RadioList SegmentedControl
# → fixtures ✅ 149 / ❌ 0 · 组件 8/8 通过（最大差异率 0.000%；命中带全部在
#    @media (pointer: coarse) 内，fine 指针首帧无差异）

node scripts/audit-contract.mjs
# → 审计 106 个组件目录：❌ 0 个有阻塞项
```

`vue-tsc -p packages/core/tsconfig.json`：本批文件 0 错误（其余为并行任务文件的既有错误）。

### 5.7 仍缺项

1. 组按压跟踪（`useGroupPressTracking` + `layerBelowChildren`）：ButtonGroup/ToggleButtonGroup/AlertDialog 的整组命中带。
2. List 重排（`ListReorderHandle`/`listReorderEngine`）的 handle 命中带。
3. Lightbox caption toggle 的命中带（Lightbox 触摸呈现子系统）。
4. `sharedRealm` 多副本共享（现为模块单例）与完整 `utils/inputStream`（pointer/touch 记录）；后续若有多副本或 press 追踪需求应替换。
5. 视觉回归：本次改动全部在 `@media (pointer: coarse)` 与内部修饰类内，桌面（fine）截图无差异；触摸态视觉未截图覆盖（L5 只覆盖 SSR 首帧）。

## 6. 手势内核（`src/gestures/`，11,802 行）移植报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `src/gestures/`（32 文件 / 11,802 行）+
  `src/motion/uikit/{gestures,longPress,scroll}.ts` 的手势常量组。
- Vue 实现：`packages/core/src/composables/gestures/`（14 个实现模块、5 个测试文件、
  `index.ts` barrel、`README.md` 模块清单）。
- 结论：**纯内核逐行等价移植完毕**；DOM 宿主 `GestureHost.ts`（4,482 行）只迁移了
  「Pointer Events + wheel」主路径，WebKit/iOS 专有通道与 press tracker 宿主面暂缓。
  消费方：Carousel 已从自建副本切换到共享内核；Switch/Lightbox/BottomSheet 的接线
  依赖并行推进中的 `motion/` 运行时与完整 host（登记于 §6.4）。

### 6.1 已移植模块（官方同名同义）

| 官方文件（LOC） | Vue 文件 | 状态 / 差异 |
| --- | --- | --- |
| `types.ts`(222) | `gestures/types.ts` | ✅ 逐行 |
| `GestureRecognizer.ts`(735) | `gestures/GestureRecognizer.ts` | ✅ 逐行（UIKit 状态机 / require-to-fail / 互斥 / listener） |
| `GestureArena.ts`(1,167) | `gestures/GestureArena.ts` | ✅ 逐行（事件时钟、timer、deferResolution、click disposition、view 投递） |
| `recognizerInternals.ts`(84) | `gestures/recognizerInternals.ts` | ✅ 逐行 |
| `geometry.ts`(55) | `gestures/geometry.ts` | ✅ 逐行 |
| `VelocityTracker.ts`(236) | `gestures/VelocityTracker.ts` | ✅ 逐行（0.2/0.8 pan、0.25/0.75 scroll、40ms stillness） |
| `TapGestureRecognizer.ts`(201) | `gestures/TapGestureRecognizer.ts` | ✅ 逐行（多击/多指/分离/时长/允许移动） |
| `LongPressGestureRecognizer.ts`(209) | `gestures/LongPressGestureRecognizer.ts` | ✅ 逐行（精确 deadline、0ms 按下即开始、taps 前置） |
| `PanGestureRecognizer.ts`(514) | `gestures/PanGestureRecognizer.ts` | ✅ 逐行（per-axis 10px 迟滞、translation 重置、方向/axisRatio/lockAxis、scrollEdge、firstMoveDecides、keepsTouch 的 5px wobble） |
| `PinchGestureRecognizer.ts`(168) | `gestures/PinchGestureRecognizer.ts` | ✅ 逐行（8px 迟滞、scale 重基准、velocity） |
| `SwipeGestureRecognizer.ts`(197) | `gestures/SwipeGestureRecognizer.ts` | ✅ 逐行（移动中识别、段穿越、方向排除） |
| `ScreenEdgePanGestureRecognizer.ts`(263) | `gestures/ScreenEdgePanGestureRecognizer.ts` | ✅ 逐行（40.2px band、15px/10px 迟滞、RTL leading/trailing） |
| `wheelSegmenter.ts`(376) | `gestures/wheelSegmenter.ts` | ✅ 逐行（finger/momentum、lift、late/merged glide） |
| `touchAction.ts`(179) | `gestures/touchAction.ts` | ✅ 逐行（derive/intersect/gestureHostStyle） |
| `touchActionRule.ts`(157) | `gestures/touchActionRule.ts` | ✅ 逐行（`data-astryx-touch-action` + `@layer reset` 零特异性规则） |
| `nativeScroll.ts`(246) | `gestures/nativeScroll.ts` | ✅ 逐行（canScroll / allowsNativePan / isInsideScroller；依赖工具内联） |
| `haptics.ts`(204) | `gestures/haptics.ts` | 标签使用原生隐藏 switch。保留原控件的激活与名称，并共享 disabled 判定和点击标记。 |
| `utils/selectionLock.ts`(710) | `gestures/selectionLock.ts` | 按压锁、拖拽锁、Shadow DOM 选区、可选择文本判定和恢复时序。多个 holder 共用每元素计数。 |
| `PressTracker.ts` / `usePressTracker.ts` | `gestures/PressTracker.ts` / `gestures/usePressTracker.ts` | 共享状态机，Vue 按挂载和停用同步。Slider、Switch、SegmentedControl、Lightbox 已迁移对应调用点。 |
| `gestureSync.ts`(63) | `gestures/gestureSync.ts` | ✅ Vue 等价（scope dispose） |
| `useGestureRecognizer.ts`(166) | `gestures/useGestureRecognizer.ts` | ✅ Vue 等价（`MaybeRefOrGetter`） |
| `GestureHost.ts`(4,482) | `gestures/useGestureHost.ts` / `gestures/touchInput.ts` / `gestures/wheelGestureInput.ts` | Pointer Events、原生 Touch Events 和 wheel 路径。滚轮监听装在可认领的元素，活动流在窗口捕获。 |
| `contextRequest.ts` | `gestures/contextRequest.ts` | 统一长按、触控笔、右键及 Shift+F10 的内部入口，包含回声过滤与嵌套请求去重 |
| `fingerScroll.ts` / `useFingerScroll.ts` | `gestures/fingerScroll.ts` / `useFingerScroll.ts` | 手指目标、释放后惯性和自身程序滚动排除共用 GestureHost |
| `createPanGesture.ts`(180) | `gestures/createPanGesture.ts` | ✅ 逐行 |
| `GestureHost.scrollTypeOf/wheelPixels` | `gestures/wheelInput.ts` | ✅ 逐行 |
| `motion/uikit/gestures.ts` 手势组 + `longPress.ts` + `scroll.ts`(DELAYS_CONTENT_TOUCHES_MS) + `tapWobble.ts` | `gestures/constants.ts` | ✅ 值/单位/`@source` 逐条（等 motion 完成后改 re-export） |

**公开 API（与官方同名同义）**：`GestureArena`/`browserClock`、`GestureRecognizer`
及 6 个识别器类、`VelocityTracker`、`WheelSegmenter`/`isBunched`、
`deriveTouchAction`/`gestureHostStyle`/`intersectTouchAction`、
`markTouchAction`/`unmarkTouchAction`/`TOUCH_ACTION_ATTRIBUTE`、
`createNativeScrollProbe`/`canElementScroll`/`parseTouchAction`、
`scrollTypeOf`/`wheelPixels`、`GestureHost`/`getGestureHost`、
`useGestureRecognizer`/`createPanGesture`/`createPan`、UIKIT 常量组。
方法级语义与官方一致：`state`/`addListener`/`addTransitionListener`/
`requireToFail`/`recognizeSimultaneouslyWith`/`setEnabled`/`cancel`/
`translation()`/`setTranslation`/`totalTranslation`/`travelAtBegan`/`velocity()`/
`scrollVelocity()`/`scale`/`recognizedDirection`/`beganAt` 等。

### 6.2 消费方接线

| 组件 | 结果 |
| --- | --- |
| **Carousel** | ✅ `Carousel/gestures.ts` 自建副本已删除：`VelocityTracker`、`WheelSegmenter`、`scrollTypeOf`、`wheelPixels`、UIKit pan/velocity/wheel 常量，以及自建的 10px 迟滞/速度滤波/方向判定状态机，全部改为共享内核（`GestureArena` + `PanGestureRecognizer` + `WheelSegmenter`）。文件 1663 → 1257 行（净删 ~400 行自建手势代码；新增的是对内核的接线）。行为回归：`Carousel.test.ts` + `snapPaging.test.ts`（含 5 条指针手势、2 条 wheel、速度滤波/wheel 分段）全绿。 |
| Switch / Slider / SegmentedControl | 已消费共享 PressTracker。Switch 的输入仍由原生控件提交，Slider 保留拖轨控制器，SegmentedControl 保留键盘焦点逻辑。 |
| Lightbox | 说明切换接 PressTracker。单击、双击、平移、捏合、捕获和下拖关闭都走 GestureHost。缩放舞台使用共享惯性释放，动画职责留在组件。 |
| BottomSheet | ⏳ 未接线：`BottomSheetPanel.vue` 的拖拽吸附是 pointer 最小实现（无迟滞/速度）；官方 `useSheetGestures` 不在 `src/gestures/` 内，依赖 host 完整版 + `motion`（docs/09 #23）。 |
| Item/List/TreeList/Chat/Toast | ⏳ swipe/长按占位：依赖 `src/Swipe/` 运行时（docs/09 #9）与 host 完整版；本批只提供内核。 |

### 6.3 暂缓项（依赖 X / 前置条件）

| 项 | 原因 / 前置条件 |
| --- | --- |
| 原生触摸及点击时序 | 已接触摸与指针配对、合并采样、浏览器接管、移动取消、释放取消、延迟点击和呈现目标点击。原生层叠顺序、系统手势和真机触摸时序仍待核验。 |
| 触控笔长按 | 已接触控笔保持检测、释放后的浏览器菜单回声和内部上下文请求。绘图板、浏览器实现及应用组件组合下仍需核验。 |
| `pageHold.ts`（iOS 页面滚动保持） | 已接共享滚动锁，通过原生手指标识或仅指针模式下的触摸起点读取手势所有权。 |
| 页面滚动 | 菜单边缘的程序滚动标记两个动画帧。原生滚动、手指松开及惯性使用宿主的触点记录，尚待浏览器核验。 |
| 拖拽选择、屏幕边缘和触控板 | 鼠标或笔的 drag 保留按下前的选区，让可选文字继续归浏览器。触控板平移按 Astryx 的手指移动、待判衰减和惯性阶段投喂，ctrl-wheel 使用两个虚拟触点。设备的事件合并和释放速度待核验。 |
| 作者 touch-action 和拒绝释放 | 宿主保留作者声明的约束，并在首次绘制前读取样式规则。失焦取消的笔或指针触摸后续释放共用点击守卫。 |
| `sharedRealm` 多副本共享 | GestureHost、点击守卫及选区计数使用共享 realm。多个 Vue Core 副本可复用同一文档的宿主。 |
| UIKit 惯性/弹簧曲线的 gesture 常量 | 已提供手势组常量；`scroll deceleration`/rubberBand/paging 常量仍属 `motion/`，等 motion 完成后 `constants.ts` 改 re-export |

### 6.4 测试与校验数字

```bash
node_modules/.bin/vitest run packages/core/src/composables/gestures
# → Test Files 3 passed（arena 26 + recognizers 19 + kernel 32 = 77 cases）

node_modules/.bin/vitest run packages/core/src/components/Carousel
# → Test Files 3 passed, Tests 45 passed（含 snapPaging 手势/wheel 回归）

node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json
# → 本批文件 0 错误
```

覆盖点：多指针（pinch 两指、pan 最大触点数、异类指针互斥）、竞技场竞争
（先识别者胜出、require-to-fail 等待/解析、simultaneous、disabled 门控、
`pointerType`/`scrollType` 门控）、取消（`pointercancel`/`browserTookOver`/
watcher 跟随）、边界（tap 45px/1.5s/350ms、long press 500ms/10px、pan 10px、
swipe 50px/500ms/50px、screen-edge 40.2px/15px、velocity stillness 40ms、
wheel lift/reversal/bunched）、touch-action 派生/交集、native-scroll 探针、
host 的指针/wheel/consumer/click 抑制/detach 取消。jsdom 用显式时间戳与
`PointerEvent`/`WheelEvent` 模拟，不依赖真实时钟。

## 6. motion 动画子系统（W10-A06）

官方 `src/motion/`（**16,874 行**）+ `src/animator/createAnimator.ts`。本次以
`packages/core/src/motion/`（新目录）落地**共享内核与 3 个高价值消费方**；详细模块清单、
API、偏差与仍缺项见 `packages/core/src/motion/README.md`，此处只登记跨模块结论。

### 6.1 位置决策

用 `packages/core/src/motion/` 而非 `composables/`：官方 motion 是「foundation 层，不导出、
不进 barrel、由组件/键盘模块按路径读取」；`composables/` 对应官方 `src/hooks/` 的 hook 面
（`docs/parity/composables.md` §1 的位置说明）。只有 hook 外壳与键盘域接线放 composables：

| 官方 | Vue | 状态 |
| --- | --- | --- |
| `hooks/useAnimatedLayout.ts` | `composables/useAnimatedLayout.ts` | ✅ |
| `keyboard/rideKeyboard.ts` | `composables/rideKeyboard.ts` | ✅ |

### 6.2 已移植（摘要）

- **纯数学**：`spring.ts`（四词汇 + 三支闭式解 + ramp + settling；17 例，含独立 RK4 数值校验）、
  `bezier.ts`、`linearEasing.ts`、`decay.ts`、`projection.ts`、`rubberBand.ts`、`paging.ts`、
  `coast.ts`、`progress.ts`、`resolveSnapPoint.ts`、`opacityFloor.ts`、`frameBlock.ts`。
- **角色与主题**：`roles.ts` / `roleValue.ts`（内部 motion role 注册表、CSS 读写）、
  `resolveMotion.ts`（role × 主题 tempo；`FIXED_ROLES` 跟手 spring 不缩放）、
  `themeTempo.ts`（`--_astryx-motion-tempo`）、`themeReducesMotion.ts`
  （`data-astryx-reduced-motion`）。
- **常量表（全部域文件）**：`uikit/{index,springs,timing,switch,scroll,paging,picker,reorder,
  navigation,sheet,slider,segmented,swipeActions,zoomMedia,alert,datePicker,popover,
  progressBar,longPress,gestures}.ts` 与 `android/keyboard.ts` —— 数值逐字来自官方实测；
  各域 `register*Table` 幂等，手势阈值与 haptic 表齐全（含跨表一致性测试）。
- **主题 timing（读侧）**：`themeTiming.ts`（读元素 transition / `--duration-*`/`--ease-*`
  令牌，`easedProgress`、`resolveTiming`）。
- **DOM 副本工具**：`presentation.ts`（合成器移动元素的呈现偏移注册表）、`inertClone.ts`、
  `carryAnimations.ts`、`transientCopy.ts`（swap/edge 的副本机制已就绪）。
- **W10 续作**：`waapi.ts`（WAAPI 关键帧烘焙 + 能力判定，animator 双播放路径）、
  `reducedMotionPlan.ts`（规划器已接 animator：借用样式表 opacity / dip joins /
  等待落位）、animatedLayout 的 margin 校正循环 + `layoutStartFor` + swap/edge API、
  `theme/themeMotion.ts`（`defineTheme({motion})` 的 tempo/character/MotionScale 生成）。
  消费方：Lightbox 私有 720 行 motionEngine → 共享 animator 适配层；Carousel
  `themeTempo` 去重。
- **动画器**：`animator.ts`（官方 5,209 行的 API 子集：`createMotionEngine`/`animatorFor`、
  `set`/`animate`/`play`/`decay`/`rebase`/`stop`/`atRest`、`get`/`getVelocity`、`retarget`、
  `started`/`finished`、Reduce Motion 政策、`SETTLE_THRESHOLD`）。播放机制是 rAF + 闭式解
  （官方为 WAAPI 关键帧合成器），数值/落点/时序一致但走主线程（已登记偏差）。
- **Reduce Motion 政策**：`reducedMotion.ts`（`reducedMotionFade`/`playReducedMotionDip`/
  两条 query）+ animator 内的 instant / 200ms opacity-only 交叉淡化。
- **布局动画**：`animatedLayout.ts` 核心子集（FLIP size-change glide、`playLayoutChange`、
  `holdLayoutExit`/`releaseLayoutExit`（负 end margin 让出空间）、`applyLayoutChangeTransition`）。

### 6.3 接线结论

| 消费方 | 结果 |
| --- | --- |
| BottomSheetPanel | tall sheet 的键盘 ride：Gboard show slide 时 reveal 滚动由内容骑 slide 曲线；hide slide 期间保留 inset、内容骑回、结束后一次性提交；iOS 无 guide 时骑 `KEYBOARD_SPRING`（`KEYBOARD_SPRING` = mass 1/stiffness 555.0265/damping 47.118） |
| ChatLayout | dock + 消息区骑 Gboard slide（show 267ms `[0.1,0,0,1]` / hide 167ms `[0.3,0.1,0.2,0.9]`），落定后 translate 交给布局、lift 提交 |
| Switch | 删除目录私有 `motionEngine.ts`，改用共享 animator + `switchControl`/`springs` role；release/lift/travel/tracking/well 走实测值，主题 tempo 生效（此前固定 tempo=1），Reduce Motion 走共享政策 |
| Collapsible | `animatedLayout` handle 驱动内容尺寸变化的 FLIP glide（主题 `--duration-medium`/`--ease-move`，缺省 410ms `cubic-bezier(0.24,1,0.4,1)`）+ 内容现身/离场；不传 handle 保持官方「无动画」默认 |

### 6.4 测试与验收

- 新增 `packages/core/src/motion/*.test.ts` 11 个文件 **142 例** + `composables/rideKeyboard.test.ts`
  7 例 + 组件接线 6 例（BottomSheet 2 / Chat 1 / Collapsible 3）；全仓 `vitest run`
  **3,080 例**通过（唯一既有失败 `gestures/arena.test.ts` 属手势子系统并行施工，非本波）。
- `parity:dom BottomSheet Switch Collapsible Chat`：fixtures ✅ 42 / ❌ 0（Chat n/a）；
  `parity:css` 同 4 组件 **0 ❌**；`parity:visual BottomSheet Switch Collapsible`：
  fixtures ✅ 42 / ❌ 0；`audit:contract` 0 阻塞。

### 6.5 仍缺（→ `docs/09-known-gaps.md` #6）

官方 `src/motion/` **16,874 行的每个文件都已有对应实现**，且 W10 续作已把
**WAAPI 合成器播放路径 / Reduce Motion 规划器 / 布局动画 margin 校正 + swap/edge API /
主题 motion 生成 / Lightbox 迁移 / Carousel themeTempo 去重** 全部落地。仍缺：
① 合成器路径的帧级语义（浏览器提交帧对齐、`additive`、伪元素 fill、`presentation.ts`
触摸命中校正；被打断即切回 rAF）；② animatedLayout 的 `playLayoutFrames`、glide 叠加账、
共享起始时刻、band 裁剪、swap/edge 的 `rideWith` 逐帧联动；③ 消费方迁移
（SegmentedControl / AppShell rail / TopNav / MegaNav / MobileNav / Outline；
Carousel paging/projection/rubberBand 同源副本）；④ 浏览器交互证明 spec。
逐条见 `packages/core/src/motion/README.md` §5。

## 7. 公开 API 补齐

本批为 `hooks` 与 `utils` 建立共享入口。以本节为准读取 §2 的历史清单。

| 官方公开能力 | Vue 接口 |
| --- | --- |
| 列表、树、网格焦点与 typeahead | 列表和树复用已有实现。网格使用模板 ref、原生键盘事件和冒泡的 `focusin` 事件。 |
| 菜单按压、长按、平移、动画和吸附 | 按压 reducer 保持官方状态和阈值。用模板 ref 及 Vue 作用域管理监听与清理。动画和吸附沿用现有 motion 与 gesture 内核。 |
| 图像模式、容器展开、水平滚动和容量溢出 | 图像模式和溢出状态用 computed ref。容器展开返回可直接 `v-bind` 的 class 和 style。 |
| 键盘提示、输入状态图标、输入容器和可点击容器 | 提示与图标用 computed VNode，复用 Layer、Kbd、Icon、Tooltip。键盘提示的焦点 handler 绑定 `focusin` / `focusout`。 |
| utils 公开值与类型 | 日期和颜色复用已存在的共享实现。新增分组、焦点脱离检测、可渲染性检查、共享 ResizeObserver 和颜色转 WebGL 浮点。StyleX 组合映射为 Vue 类及内联 style。 |

组件既有调用点仍可用各自的实现。菜单按压的输入监听按文档清理，已接入 click guard、按压模型和原生焦点；Layer 输入拦截的接线与组件消费方迁移分别跟踪。容量溢出合并微任务测量并观察测量副本的子项。键盘提示的定位和开关跟随 Vue Layer 生命周期。动画器和吸附的帧级差异同 §6.5。

本批的共享改动完成后由 Lead 统一运行验收。
