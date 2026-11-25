# @syntrofic/core/composables — 共享 composables

Astryx Design System（`@astryxdesign/core@0.7.17`，React 19）内部 hooks 的 Vue 3.5
移植。原则见 `docs/01-architecture.md` ADR-6 与 `docs/02-porting-conventions.md` §4：
**一份实现全库共享，接口与官方 hook 同名同义**，依赖 DOM 的只在 `onMounted` 后触碰 DOM
（SSR 安全）。

- 每个文件头 JSDoc 注明：官方来源文件、输出、逐条保留的语义、**Vue ↔ React 语义差异**。
- 完整的「已移植 / 未移植 + 需要它的组件」清单见 `docs/parity/composables.md`。
- 本目录同时承载官方 `src/utils/*` 中与 hooks 配套的纯工具（任务约束：`utils/` 目录
  不可写，统一放这里）；组件层应从 `@syntrofic/core/composables` 导入，不要复制实现。

## 文件清单

| 官方来源（v0.7.17） | Vue 实现 | 状态 | 关键差异 |
| --- | --- | --- | --- |
| `hooks/useMergedRefs.ts` + `utils/mergeRefs.ts` | `useMergedRefs.ts`（`mergeRefs`/`useMergedRefs`） | ✅ | callback ref 不需要返回 cleanup（Vue 卸载时以 `null` 回调）；参数放宽为 `MergedRefValue` 以可直接用于模板 `:ref`/`h()` |
| `hooks/useCommittedRef.ts` | `useCommittedRef.ts` | ✅ | `useInsertionEffect` → `watch(..., {flush:'post'})`；`{current}` → 只读 `Ref`；保留 `useCommittedRefInto`、`asCommittedRef` 兼容视图 |
| `hooks/useIsomorphicLayoutEffect.ts` | `useIsomorphicLayoutEffect.ts` | ✅ | 客户端 `onMounted` + `onBeforeUnmount` 清理；SSR no-op；依赖重跑请用 `watch(..., {flush:'post'})` |
| `hooks/useIsHydrating.ts` | `useIsHydrating.ts` | ⚠️ | Vue 无公开 hydration 标志：SSR 恒 true、客户端首帧 true、挂载后 false（CSR 首帧也 true，与官方不同） |
| （官方无同名 hook；从组件受控模式提炼） | `useControllableState.ts` | ✅ | 官方组件内联模式提炼；`value !== undefined` 即受控、受控也触发 `onChange`；返回 `[Ref, setter]` |
| `hooks/useMediaQuery.ts` + `utils/coarsePointer.ts` + `utils/touchQueries.ts` | `useMediaQuery.ts` + `mediaQuery.ts` | ✅ | SSR/首帧返回 `serverDefault`，`onMounted` 后校正；`query` 响应式；同 query 共享监听 |
| `hooks/useAnnounce.ts`（核心子集） | `useAnnounce.ts` | ⚠️ | 常驻 live region、同帧合并/去重、2s 清空、`hasReplace` 撤回均一致；**未移植模态内播报路由**（`ModalAnnounceProvider`/`modalAnnounce.ts`）；sharedRealm → 模块单例 |
| `hooks/useDevWarning.ts` + `utils/devWarning.ts` | `useDevWarning.ts` + `devWarning.ts` | ✅ | `message`/`condition` 支持响应式 getter；警告时机 = 挂载后 + post-flush |
| `hooks/useFocusTrap.ts` + `hooks/focusableSelector.ts` | `useFocusTrap.ts` + `focusableSelector.ts` + `nodeType.ts` | ⚠️ | Tab 包含/回绕/radio 折叠/focusFirst 逐行一致；Escape 暂由 trap 自己监听（官方交给 `useLayerDismissal` 栈）；焦点返回为简化版（无 return chain） |
| `hooks/useScrollLock.ts` + `rootScrollStyles.ts` + `scrollbarGutter.ts` | `useScrollLock.ts` + `rootScrollStyles.ts` + `scrollbarGutter.ts` | ⚠️ | 样式锁/认领栈/gutter 逐行一致；**未移植 `gestures/pageHold` 的 iOS 单指滚动拦截** |
| `hooks/useFocusReturnVisibility.ts` | `useFocusReturnVisibility.ts` | ✅ | 参数收窄为 `{readModality}` 最小结构（`utils/interactionModality` 未移植）；状态为只读 `Ref` |
| `hooks/useHotkeys.ts` + `utils/isApplePlatform.ts` + `utils/ime.ts` | `useHotkeys.ts` + `platform.ts` | ✅ | `hotkeys` 支持响应式 getter；`onMounted` 订阅 |
| `hooks/useInteractiveRole.ts` + `InteractiveRoleContext/` | `useInteractiveRole.ts` | ✅ | React shared context → `InjectionKey` + `provide/inject`；`INTERACTIVE_ROLE_CONTEXT` 为 key 的唯一事实来源 |
| `hooks/usePressFeedback.ts` + `utils/pressGesture.ts` + `utils/pressFeedback.ts`（核心子集） | `usePressFeedback.ts` + `pressGesture.ts` + `pressFeedback.ts` | ⚠️ | 纯状态机逐行一致；控制器保留委托/属性写/延迟/刹车/淡出；**未移植 press box、pressHeld、menu marker、press group tracker、boxHold**（依赖未移植子系统） |
| `hooks/useClipboard.ts` | `useClipboard.ts` | ✅ | options 支持响应式；`isCopied`/`isFailed` 为只读 `Ref`；scope dispose 清理计时 |
| `utils/composeEventHandlers.ts` | `composeEventHandlers.ts` | ✅ | `SyntheticEvent` → 原生 `Event` |
| `utils/getKey.ts` | `getKey.ts` | ✅ | 无差异 |
| `utils/nodeType.ts`（焦点/可见性子集） | `nodeType.ts` | ✅ | 仅移植焦点管理用到的判定 |
| `utils/layoutViewport.ts` | `layoutViewport.ts` | ✅ | `layoutViewportHeight` 逐行一致（WebKit 缩放 px 判定 + 经典横向滚动条扣除） |
| `keyboard/keyboardHeight.ts`（核心子集） | `keyboardHeight.ts` | ⚠️ | 高度/每 window 一组上报/focus 路由/`refuseFocusReveal`/分步 hide 合并；**未移植** reveal-pan、`claimTapFocus`、`focusAtPoint`、触摸计数 |
| `keyboard/keyboardModel.ts` | `keyboardModel.ts` | ✅ | guide 的无时钟状态机逐行一致；Gboard 实测常量与 bezier 内联（与 `motion/android/keyboard.ts`、`motion/bezier.ts` 数值一致；W10-A06 后 motion 已落地，去重留待后续） |
| `keyboard/keyboardLayoutGuide.ts` | `keyboardLayoutGuide.ts` | ✅ | 每 window 一个 guide、prediction 校验、focus handoff、profile 判定 |
| `keyboard/revealBand.ts` | `revealBand.ts` | ✅ | `distanceIntoBand` 逐行一致 |
| `keyboard/keyboardTarget.ts`（子集） | `keyboardTarget.ts` | ⚠️ | 注册表/`followsKeyboard`/`coveredBy`/字段常量；**未移植** followKeyboard、keepFieldAboveKeyboard、watchPans、tap 路由 |
| `keyboard/useMobileKeyboard.ts`（核心子集） | `useMobileKeyboard.ts` | ⚠️ | inset 预留 + 聚焦 reveal + dismiss + 键盘落下恢复滚动 + **ride（W10-A06：Gboard slide / iOS `KEYBOARD_SPRING`）**；**未移植** document scroll 回滚、observer 重 reveal、reveal-pan |
| — | `keyboardTestHarness.ts` | 测试工具 | 安装/还原 `visualViewport` stub、模拟 cap 后的盒子；**不进公共 barrel** |

`index.ts` 汇总上述全部导出；`*.test.ts` 为各 composable 的 vitest 用例（jsdom）。
软键盘子系统的新增导出尚未加进 `index.ts`（由 Lead 统一维护），组件内部用相对路径
`../../composables/<file>` 引用；需要的 barrel 导出清单见 `docs/parity/composables.md` §4.4。

## 用法约定

```ts
import {
  useMergedRefs,
  useCommittedRef,
  useControllableState,
  useIsHydrating,
  useScrollLock,
  useFocusTrap,
} from '@syntrofic/core/composables';
```

- **响应式参数**一律接受 `MaybeRefOrGetter`（`() => props.x`），模板里直接绑返回的
  `Ref`；逻辑代码读 `.value`。
- **SSR**：所有 DOM 访问都在 `onMounted`/`watch(flush:'post')` 内；composable 可在
  `setup` 顶层安全调用。
- **ref 合并**：`useMergedRefs(...)` 返回的函数可直接用于模板 `:ref` 或 `h(..., {ref})`。
- **按压**：`const pressable = usePressFeedback()`，然后
  `<button v-bind="pressable" class="astryx-button">`，样式读 `[data-astryx-press]`。
- **软键盘**：`subscribeKeyboardHeight(window, fn)` 是全库唯一的键盘上报源（不要自行
  `visualViewport.addEventListener`）；surface 用 `useMobileKeyboard(targetRef, {inset:true,...})`
  拿 inset，`getKeyboardLayoutGuide(window).subscribe(t => ...)` 拿键盘滑动的时序。

## 自测

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/composables
```

## Wave 9 batch B 新增

| 官方来源（v0.7.17） | Vue 实现 | 状态 | 关键差异 |
| --- | --- | --- | --- |
| `internal/useDismissSearchOnTouchDrag.ts` | `useDismissSearchOnTouchDrag.ts` | ✅ | 逐条移植（单指、8px 阈值、多指放弃、不监听 scroll）；Tokenizer / PowerSearch 触摸 sheet 复用的内部 hook，未进入 barrel（Lead 统一加） |
| `hooks/useBusyAnnouncement.ts` | `useBusyAnnouncement.ts` | ⚠️ | 每次 busy 开始一帧后播报一次、`settle()` 在结果播报前撤回；**模态内 live region 路由未移植**（写页面级 region），`elementRef` 参数保留未用。Tokenizer / PowerSearch 使用 |

## W11 触摸命中带（2026-11-25）

| 官方来源（v0.7.17） | Vue 实现 | 状态 | 关键差异 |
| --- | --- | --- | --- |
| `utils/hitArea.ts`（1464） | `hitArea.ts` | ✅ | 逐行等价（44px 最小目标、邻居竞争/裁剪、`groupGrowth`、`resolveHitTarget`、coarse 门控、每帧 4ms 预算、滚动闸门、按下竞争、`resetHitAreaForTests`）；`sharedRealm` → 模块单例；`utils/inputStream` 只用到的共享监听子集内联在文件末尾 |
| `utils/touchHitArea.ts`（220） | `useTouchHitArea.ts` | ✅ | `watchAtRest`/`holdWatch` 逐行保留；React callback ref → Vue 函数式 ref（`enabled` 支持响应式）；新增 `useHitAreaWatch`（元素 ref 版）与 `useRawHitAreaWatch`（官方直接 `watchHitArea` 的消费方，Switch） |
| `internal/touchHitArea.stylex.ts`（70） | 各消费方 SFC `<style>` 的 `@media (pointer: coarse)` `::after` 带 | ✅ | 逐声明复刻（负 inset + evenodd clip-path）；无 StyleX 跨模块类，内联到消费方（同 Button 先例） |
| `Button/buttonHitArea.ts`（29） | `buttonHitArea.ts` | ✅ | `BUTTON_HIT_AREA` + `ButtonHitAreaContext` → `InjectionKey`/`provide`/`inject` |
| `Field/InputClearButton.tsx` 的 `CLEAR_BUTTON_HIT_AREA`（~60） | `clearButtonHitArea.ts` | ✅ | `PART_REACH=2` + `clearButtonGrowth`（field 邻近部件裁剪）；提到 composables 供 7 个清除按钮调用点提供 |
| `utils/sharedMutationObserver.ts`（164） | `sharedMutationObserver.ts` | ✅ | 逐行等价；供 hitArea 与后续 truncation/AppShell/CheckboxList 复用 |

用法（消费方）：

```ts
// 元素可直接绑 :ref：官方 useTouchHitArea 的 Vue 同形
const hitAreaRef = useTouchHitArea(() => !isDisabled.value)
<span :ref="hitAreaRef" class="astryx-x__hit-area" />

// 元素经组件实例/模板 ref 才能拿到：等价语义
useHitAreaWatch(rowEl, () => !isDisabled.value)

// 官方直接 watchHitArea（Switch）：裸测量，insets 直接写元素
useRawHitAreaWatch(surfaceEl, () => !props.isDisabled)
```

命中带 CSS 必须在消费方 SFC 的 `@layer astryx-base` + `@media (pointer: coarse)` 下，
把 `::after` 画成「外扩矩形挖掉宿主盒子」的伪元素（见任一消费方；Button 为模板）。
barrel 导出清单见 `docs/parity/composables.md` §5.2（由 Lead 添加）。

## motion 动画子系统（W10-A06）

共享内核在 `packages/core/src/motion/`（官方 `src/motion/` 16,874 行的子集；
模块清单/API/偏差/仍缺项见该目录 `README.md`）。composables 侧的入口：

| 官方 | Vue | 状态 |
| --- | --- | --- |
| `hooks/useAnimatedLayout.ts` | `useAnimatedLayout.ts` | ✅ handle 外壳（`createAnimatedLayout(() => containerRef.value)`） |
| `keyboard/rideKeyboard.ts` | `rideKeyboard.ts` | ✅ 键盘 slide ride（Gboard 曲线 / UIKit spring 由调用方选） |

`useMobileKeyboard`（BottomSheet）与 `Chat/useChatKeyboard`（ChatLayout）已接线 ride；
`useAnimatedLayout` 交给 Collapsible 的 `animatedLayout` prop。
