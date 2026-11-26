# composables/gestures — 官方手势内核的 Vue 移植

- 官方来源：`@astryxdesign/core@0.7.17` 的 `src/gestures/`（**11,802 行**，32 个文件）
  与 `src/motion/uikit/{gestures,longPress,scroll}.ts` 的手势常量组。
- 本目录包含识别器、竞技场、速度、原生滚动探针和 Vue 宿主。宿主接 Pointer Events、
  Touch Events、wheel、按压跟踪、释放取消和点击重放。剩余差异见
  `docs/parity/composables.md` §6。
- 历史内核批次通过 77 条用例和类型检查。此记录早于现有原生触摸、按压和选区实现。

## 模块清单（官方同名同义）

| # | 官方文件（LOC） | Vue 文件 | 状态 |
| --- | --- | --- | --- |
| 1 | `types.ts`(222) | `types.ts` | ✅ 逐行 |
| 2 | `GestureRecognizer.ts`(735) | `GestureRecognizer.ts` | ✅ 逐行 |
| 3 | `GestureArena.ts`(1,167) | `GestureArena.ts` | ✅ 逐行（含事件时钟、timer、deferResolution、click disposition） |
| 4 | `recognizerInternals.ts`(84) | `recognizerInternals.ts` | ✅ 逐行 |
| 5 | `geometry.ts`(55) | `geometry.ts` | ✅ 逐行 |
| 6 | `VelocityTracker.ts`(236) | `VelocityTracker.ts` | ✅ 逐行（常量来自 `constants.ts`） |
| 7 | `TapGestureRecognizer.ts`(201) | `TapGestureRecognizer.ts` | ✅ 逐行 |
| 8 | `LongPressGestureRecognizer.ts`(209) | `LongPressGestureRecognizer.ts` | ✅ 逐行 |
| 9 | `PanGestureRecognizer.ts`(514) | `PanGestureRecognizer.ts` | ✅ 逐行（含 scrollEdge / firstMoveDecides / keepsTouch） |
| 10 | `PinchGestureRecognizer.ts`(168) | `PinchGestureRecognizer.ts` | ✅ 逐行 |
| 11 | `SwipeGestureRecognizer.ts`(197) | `SwipeGestureRecognizer.ts` | ✅ 逐行 |
| 12 | `ScreenEdgePanGestureRecognizer.ts`(263) | `ScreenEdgePanGestureRecognizer.ts` | ✅ 逐行 |
| 13 | `wheelSegmenter.ts`(376) | `wheelSegmenter.ts` | ✅ 逐行 |
| 14 | `touchAction.ts`(179) | `touchAction.ts` | ✅ 逐行 |
| 15 | `touchActionRule.ts`(157) | `touchActionRule.ts` | ✅ 逐行（零特异性规则 + adoptedStyleSheets） |
| 16 | `nativeScroll.ts`(246) | `nativeScroll.ts` | ✅ 逐行（共享工具内联于 `domUtils.ts`） |
| 17 | `haptics.ts`(204) | `haptics.ts` | 原生 switch 触觉、振动、支持探测 |
| 18 | `utils/selectionLock.ts`(710) | `selectionLock.ts` | 长按锁、拖拽选区保留、Shadow DOM 光标位置 |
| 19 | `gestureSync.ts`(63) | `gestureSync.ts` | ✅ Vue 等价（scope dispose） |
| 20 | `useGestureRecognizer.ts`(166) | `useGestureRecognizer.ts` | ✅ Vue 等价（`MaybeRefOrGetter` element/isEnabled；模板 ref 同步接线，等价 layout effect） |
| 21 | `GestureHost.ts`(4,482) | `useGestureHost.ts` | ⚠️ 主路径子集（见下） |
| 22 | `createPanGesture.ts`(180) | `createPanGesture.ts` | ✅ 逐行 |
| 23 | `GestureHost.scrollTypeOf/wheelPixels` | `wheelInput.ts` | ✅ 逐行 |
| 24 | `motion/uikit/gestures.ts` 手势组 + `longPress.ts` + `scroll.ts`(DELAYS) + `tapWobble.ts` | `constants.ts` | ✅ 值/单位/`@source` 逐条 |

## API 形状（与官方的对应）

```ts
import {
  GestureArena, browserClock,            // 仲裁器 + 事件时钟
  GestureRecognizer,                     // UIGestureRecognizer 基类
  TapGestureRecognizer, LongPressGestureRecognizer,
  PanGestureRecognizer, PinchGestureRecognizer,
  SwipeGestureRecognizer, ScreenEdgePanGestureRecognizer,
  VelocityTracker, WheelSegmenter, isBunched,
  deriveTouchAction, gestureHostStyle, intersectTouchAction,
  markTouchAction, unmarkTouchAction, TOUCH_ACTION_ATTRIBUTE,
  createNativeScrollProbe, canElementScroll, parseTouchAction,
  scrollTypeOf, wheelPixels,
  GestureHost, getGestureHost,            // per-document 宿主
  useGestureRecognizer, createPanGesture, createPan,
  UIKIT_TAP, UIKIT_LONG_PRESS, UIKIT_PAN, UIKIT_SWIPE, UIKIT_PINCH,
  UIKIT_SCREEN_EDGE_PAN, UIKIT_VELOCITY, UIKIT_PRESS,
  LONG_PRESS_DURATION_MS, TAP_WOBBLE, ...
} from '@syntrofic/core/composables/gestures';
```

- 识别器 API 与官方逐条同名：`state`/`addListener`/`addTransitionListener`/
  `requireToFail`/`recognizeSimultaneouslyWith`/`setEnabled`/`cancel`/
  `translation()`/`velocity()`/`scale`/`recognizedDirection` 等。
- 竞技场 API：`began/moved/ended/cancelled/browserTookOver/advanceTime/
  isClaimed/participantsOf/consumerOf/onClaim/onRelease/onDeferredClick/onIdle`。
  时间只在事件时间戳上推进（测试可完全离线驱动）。

## 与官方的偏差（逐条）

1. **GestureHost** 接收 Pointer Events、原生 Touch Events 和 wheel。在支持原生触摸的窗口，
   手指起落使用 Touch Events，已配对的指针提供移动样本和释放时刻。能力判定要求
   `ontouchstart` 与 `Touch` 接口同时存在：jsdom 只暴露事件处理器属性而没有
   `Touch` 实现，因此退回 Pointer Events 主路径。宿主按认领结果取消
   `touchmove` 或 `touchend`，通过共享 click guard 处理延迟重放与呈现位置重定向。
   屏幕边缘布局变化触发重新测量，ctrl-wheel 按捏合手势投喂两个虚拟触点。
   触控板平移按时间和速度读取手指移动、待判衰减和松手后的惯性。真实设备事件时序仍待核验。
2. **只保留手势组的 UIKIT 常量**：`motion/uikit/gestures.ts` 的滚动/弹簧/动画常量
   仍属 motion 子系统；等 `motion/` 完成后 `constants.ts` 应改为 re-export。
3. **`domUtils.ts` 内联了未共享的工具**（`utils/flatTree`、`utils/scrollView`、
   `utils/touchQueries`、`hooks/isRtlElement`）；这些模块移植后应改为 re-export。
4. **`selectionLock`** 在共享鼠标与笔手势认领时保留按下前的选区，给浏览器保留可选择文字上的拖拽。
5. **`PressTracker.ts` 和 `usePressTracker.ts`** 在共享 GestureHost 投喂
   `ControlEvent`。普通组件的全局按压着色继续使用独立的 `pressFeedback`。
6. `pageHold.ts` 已接到模态滚动锁，优先按原生手指标识读取手势所有权。
   `contextRequest.ts` 处理长按、右键和上下文菜单按键，`fingerScroll.ts` 跟踪手指驱动的
   滚动和释放后的惯性。其他行为差异见 `docs/parity/composables.md`。

## 消费方

| 组件 | 用到的内核 | 备注 |
| --- | --- | --- |
| Carousel | `GestureArena` + `PanGestureRecognizer` + `WheelSegmenter` + `VelocityTracker` + 常量 | 自建 1663 行 `gestures.ts` 中的速度滤波/wheel 分段/手势状态机已删除，改为共享内核（DOM 接线保留在 Carousel 侧） |
| Slider / Switch / SegmentedControl | 共享 `PressTracker` 与 GestureHost | 交互状态和绘制动画分别接线 |
| Lightbox | 说明区域的按压、单击、双击、平移、捏合、下拖关闭和滚轮 | 缩放状态和过渡继续由组件控制 |
| BottomSheet | `useSheetGestures` 与共享手势宿主 | 复杂叠放与中断时序待核验 |
| Item/List/TreeList/Chat | swipe/长按占位 | 待 Swipe 运行时（docs/09 #9）与 host 完整版 |
| Toast | 自建 swipe 手势 | 待 Swipe 运行时 |
