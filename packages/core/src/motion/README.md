# motion — 动画子系统（Astryx `src/motion/` 的已移植子集）

- 官方来源：`@astryxdesign/core@0.7.17` `src/motion/`（**16,874 行**，含 `uikit/`、`android/`）
  与 `src/animator/createAnimator.ts`（325 行，`createAnimator` doc 入口）
- 本目录：`packages/core/src/motion/`（新增，**不从包入口导出**，与官方一致 —— 官方
  README 明确「Nothing here is exported from the package entry point」）
- 位置决策：**用 `src/motion/` 而不是 `src/composables/`**。理由：官方对 motion 的定位是
  「foundation 层，不导出、不进 barrel、由组件/键盘模块按路径读取」，而不是组件可用的
  hook；`composables/` 在本仓库对应官方 `src/hooks/` 的公开/内部 hook 面（见
  `docs/parity/composables.md`）。只有 **hook 外壳**（`useAnimatedLayout`）和
  **键盘域接线**（`rideKeyboard`）放在 `composables/`，因为它们消费 `keyboard*` 模块。

## 1. 已移植模块清单

| 官方文件（LOC） | Vue 文件 | 状态 | 说明 |
| --- | --- | --- | --- |
| `spring.ts`（551） | `spring.ts` | ✅ 逐函数等价 | 阻尼谐振子四词汇（mass/stiffness/damping、duration/bounce、response/dampingRatio、UIKit legacy）、三支闭式解 `solveSpring`、`solveSpringTowardRamp`、`settlingDuration`、`springFromUIKitDampingDuration` |
| `decay.ts`（126） | `decay.ts` | ✅ | UIScrollView 动量 coast 闭式解（值/速度/静止点/落定/到值时间） |
| `projection.ts`（116） | `projection.ts` | ✅ | WWDC18 投影 + `selectSnapPoint` |
| `resolveSnapPoint.ts`（194） | `resolveSnapPoint.ts` | ✅ | 释放策略（flick/回拉取消/投影/步数限制） |
| `rubberBand.ts`（115） | `rubberBand.ts` | ✅ | 橡皮筋、逆、斜率、clamp/unclamp |
| `paging.ts`（171） | `paging.ts` | ✅ | UIKit paging settle 积分表、`setContentOffset(animated:)` 曲线（含 retarget 接续） |
| `coast.ts`（157） | `coast.ts` | ✅ | 动量曲线（越界回弹标 `isTransition`、撞边交给边缘 spring） |
| `progress.ts`（155） | `progress.ts` | ✅ | `progressCurve` / `mapProgress` / `mapRange` / `presentedProgressVelocity` |
| `opacityFloor.ts`（18） | `opacityFloor.ts` | ✅ | `ENTRANCE_OPACITY_FLOOR` |
| `frameBlock.ts`（16） | `frameBlock.ts` | ✅ | `LATE_START_MS` |
| `themeTiming.ts`（319） | `themeTiming.ts` | ✅ | 读元素 transition / 主题 timing 令牌（`--duration-*`/`--ease-*`），`easedProgress`、`resolveTiming` |
| `presentation.ts`（201） | `presentation.ts` | ✅ | 合成器移动元素的呈现偏移注册表（批量通知、跨 shadow/slot 累加、resolve 写入） |
| `inertClone.ts`（127） | `inertClone.ts` | ✅ | 不参与页面的克隆、`paintedBackground` |
| `carryAnimations.ts`（412） | `carryAnimations.ts` | ✅ | CSS 动画/transition 状态读取与在副本上续跑 |
| `transientCopy.ts`（368） | `transientCopy.ts` | ✅ | `inertCopy` / `placeOver` / `visiblePartCopy` / `wrapText` / 继承与滚动恢复 |
| `uikit/scroll.ts`（125）、`uikit/paging.ts`（196）、`uikit/picker.ts`（119）、`uikit/reorder.ts`（101）、`uikit/navigation.ts`（87）、`uikit/sheet.ts`（76）、`uikit/slider.ts`（105）、`uikit/segmented.ts`（99）、`uikit/swipeActions.ts`（142）、`uikit/zoomMedia.ts`（172）、`uikit/alert.ts`（43）、`uikit/datePicker.ts`（68）、`uikit/popover.ts`（71）、`uikit/progressBar.ts`（102）、`uikit/longPress.ts`（29）、`uikit/gestures.ts`（403）、`uikit/index.ts`（93） | `uikit/*` 同名文件 | ✅ 数值逐字 | UIKit 常量表全部域文件（含手势阈值/haptic 表/跨表一致性）；各域 `register*Table` 幂等 |
| `bezier.ts` | `bezier.ts` | ✅ 逐函数等价 | `cubicBezier`（牛顿 + 二分） |
| `linearEasing.ts` | `linearEasing.ts` | ✅ | `linear()` easing 文本、`sampleCount` |
| `roles.ts`（310）+ `roleValue.ts`（106） | `roles.ts` + `roleValue.ts` | ✅ 逐函数等价 | 内部 motion role 注册表、CSS 值格式/解析、`parseCssEasing` |
| `themeTempo.ts` | `themeTempo.ts` | ✅ | `--_astryx-motion-tempo`（非正数/缺省 = 1） |
| `privateAttributes/reducedMotion.stylex.ts` | `themeReducesMotion.ts` | ✅ 同语义 | `data-astryx-reduced-motion` 标记读取（主题对所有人降级动效） |
| `resolveMotion.ts`（222） | `resolveMotion.ts` | ✅ 逐函数等价 | role × tempo；`resolveSettleMs` / `resolveMoveTiming`；`FIXED_ROLES`（跟手 spring 不缩放） |
| `uikit/springs.ts`（599） | `uikit/springs.ts` | ✅ 数值逐字 | 全部 spring 行 + `springs` 表 + `registerSpringsTable`（19 个 role 自注册） |
| `uikit/timing.ts`（226） | `uikit/timing.ts` | ✅ 数值逐字 | `timing` / `press` / `reducedMotionCrossFade` / 两条注册函数 |
| `uikit/switch.ts`（174） | `uikit/switch.ts` | ✅ 数值逐字 | `switchControl` + `registerSwitchTable` |
| `android/keyboard.ts`（96） | `android/keyboard.ts` | ✅ 数值逐字 | Gboard slide 时长/曲线（`composables/keyboardModel.ts` 仍有一份等价内联常量，见 §5） |
| `animator.ts`（5,209） | `animator.ts` | ⚠️ **API 子集** | 共享 animator（见 §2）。**双播放路径**：浏览器有 Web Animations 时把曲线烘焙成线性关键帧交给合成器（`waapi.ts`），否则 rAF 逐帧写内联样式；两路共用段模型与解析呈现值 |
| `reducedMotionPlan.ts`（282） | `reducedMotionPlan.ts` | ✅ 逐函数等价 | Reduce Motion 规划器（atOnce/holds/opacity 淡化/透明时落位/借用样式表 opacity/dip joins），已接入 animator |
| `reducedMotion.ts`（184） | `reducedMotion.ts` | ✅ 核心子集 | `reducedMotionFade`、`playReducedMotionDip`、两条 media query；animator 内部走 `reducedMotionPlan.ts` |
| （animator.ts 的采样/合成器部分） | `waapi.ts` | ✅ 子集 | `supportsWebAnimations`、`bakeSamples`（30Hz 网格 + 二分细化到每通道容差）、通道映射；os 关键帧上限 1200 |
| `animatedLayout.ts`（4,139） | `animatedLayout.ts` | ⚠️ **核心子集** | FLIP size-change glide、内容现身/离场 hold、chevron transition（见 §3） |
| `keyboard/rideKeyboard.ts`（100） | `composables/rideKeyboard.ts` | ✅ 逐函数等价 | 键盘 slide ride（Gboard / UIKit spring 由调用方选） |
| `hooks/useAnimatedLayout.ts` | `composables/useAnimatedLayout.ts` | ✅ | handle 的 Vue 外壳（stable closure） |

官方 motion 文件**已全部有对应实现**，只剩两类「非文件移植」的余量（§5）：
`LayoutChangeSnapshot.tsx` 是 React 类组件（Vue 以 flush:pre/post watch 等价替代）、
`__tests__/animator.interaction.browser.spec.ts` 是浏览器证明（需要 Playwright 交互
harness，属工具而非源码）。

## 2. animator API（与官方同名同义）

```ts
import {animatorFor, createMotionEngine, springs, registerSwitchTable, SETTLE_THRESHOLD}
  from '<相对路径>/motion';

const animator = animatorFor(element);     // 一个元素一个 animator
animator.set({y: offset});                 // 拖拽：每帧写一次，不渲染
const handle = animator.animate({y: detent}, {spring: springs.sheetDetent},
  {velocity: {y: 1200}});                  // spring，交给 resolveMotion 按主题 tempo 解析
animator.get('y'); animator.getVelocity('y');
handle.retarget({y: 0});                   // 保留速度、同一句柄
await handle.finished;                     // true = 落定；false = 被 stop/set/打断
animator.play({opacity: curve});           // 任意闭式曲线
animator.decay({y: coastCurve});           // 动量（isTransition 曲线走 Reduce Motion 政策）
animator.rebase({y: shift});               // 布局位移：曲线整体平移，屏幕不跳
animator.stop(['y']); animator.atRest(); animator.dispose();
animator.reducedMotion({touchRelease});    // 'off' | 'crossfade' | 'instant'
```

- 驱动 `x`/`y`/`rotate`/`scaleX`/`scaleY`/`opacity` → 元素独立 CSS 属性
  `translate` / `rotate` / `scale` / `opacity`（元素自己的 `transform` 不动；恒等值移除内联）。
- `animate` 从呈现值 + 呈现速度出发（重定向连续）；每个 spring 经 `resolveMotion` 按
  **主题 tempo** 解析（`tempo=1.5` 时落定时长 ×1.5）。
- Reduce Motion（`prefers-reduced-motion` 或主题 `data-astryx-reduced-motion`）：不移动、
  不缩放、不弹；**粗主指针或 `touchRelease`** → 200ms opacity-only 交叉淡化（进入先落位
  再淡入 / 退场先淡出再落位 / 其他移动淡出→落位→淡入）；其他指针立即落位。
- `SETTLE_THRESHOLD` 与官方一致（x/y 0.05、rotate 0.01、scale 1e-4、opacity 0.001）。
- **播放**：有 Web Animations 时按通道（translate/rotate/scale/opacity）烘焙线性关键帧
  （30Hz 网格 + 二分细化到每通道容差，≤1200 帧），`easing:'linear'`、`fill:'forwards'`
  交给合成器；段模型解析 `get`/`getVelocity`，`animation.finished` 时把内联终值写回并
  退掉动画（end-state 不闪）。被打断/重定向/`rebase` 时取消该通道动画并切回 rAF 续跑
  （正确性优先）。无 WAAPI（jsdom/老浏览器）或注入自定义 `requestFrame` 时全程 rAF。
- **Reduce Motion**：交给 `reducedMotionPlan`（借用元素样式表 opacity 时 dip 从它淡出并
  归还；命名等待中 dip 的调用 joins；等待落位的位移在不可见时刻落位）。
- `MotionHandle`：`properties` / `finished` / `started` / `value()` / `velocity()` /
  `curve()` / `retarget()` / `stop()`，与官方同形。

## 3. animatedLayout（Collapsible 接线）

```ts
const containerRef = ref<HTMLElement | null>(null);
const animatedLayout = useAnimatedLayout({containerRef});
// <div ref="containerRef">
//   <Collapsible :animated-layout="animatedLayout">…</Collapsible>
// </div>
```

- `reportLayoutChange(handle, getElement)` 在提交前记录旧布局，`animate(beforeMove?)` 排队合并同一区域的变化。`beforeMove` 在新位置已读、滑动开始前收到候选元素。
- `playLayoutChange` 让元素从指定逻辑边缘揭示，支持 WAAPI 的浏览器返回这次入场动画。减少动态效果时按指针策略淡入或直接落位。
- `holdLayoutExit` 实测逻辑边距能否让出元素的位置。`releaseLayoutExit` 撤销原生或回退动画并还原内联样式，同帧反转从当时的可见比例接续。
- `applyLayoutChangeTransition`：披露控件（chevron）的内联 transition 时长/曲线与
  glide 一致；无 handle 时清掉内联值，让组件自己的 transition 生效。
- 时长/曲线取区域上的 `--duration-medium` / `--ease-move`（缺省 410ms /
  `cubic-bezier(0.24, 1, 0.4, 1)`）；Reduce Motion：细指针立即落位，粗指针 200ms 淡化。

## 4. 接线效果（本波）

| 消费方 | 接线 | 效果 |
| --- | --- | --- |
| **BottomSheetPanel** | `useMobileKeyboard` 的 `move:'ride'` + `inset` 路径 | 键盘弹起 reveal 滚动时，内容先画回旧位置、按 Gboard 自己发布的 slide 曲线（`showMs 267` / `showCurve [0.1,0,0,1]`）骑到新位置；键盘落下时内容在 slide 期间骑回静止位置，slide 结束后一次性提交 inset/滚动（无跳变）。无 guide 的触摸浏览器（iOS Safari / Firefox for Android）用 `KEYBOARD_SPRING`（mass 1 / stiffness 555.0265 / damping 47.118，临界 response 0.2667s）落回。 |
| **ChatLayout** | `useChatKeyboard` 订阅 `getKeyboardLayoutGuide` | 粗指针 + Chrome 上 dock（及「跟随最新消息」时的消息区）用 `rideKeyboard` 骑 Gboard slide（`hideMs 167` / `hideCurve [0.3,0.1,0.2,0.9]`）；ride 期间布局保持旧 `lift`，落定后把 translate 交给布局（`set({y: target + moved})` → 0），屏幕不跳。无 guide 时仍是「布局跟随高度」。 |
| **Switch** | `useSwitchTouch` 改用共享 `animator`（删除私有 `motionEngine.ts`） | release/lift/travel/tracking/wellOn/wellOff 全部走 `switchControl` 表（iOS 26.2 实测值）+ `springs` 表；`registerSwitchTable()` 注册 role，主题 tempo 通过 `resolveMotion` 生效（此前固定 tempo=1）；Reduce Motion 从「直接落值」升级为共享政策（粗指针交叉淡化）。 |
| **Collapsible** | `animatedLayout` prop + `useAnimatedLayout` | 传入 handle 时打开/关闭会测量前后布局：内容之后的内容按主题 medium move 曲线滑动（410ms）；关闭时内容留屏淡出并让出空间、之后的内容滑上来；chevron 的 transition 与 glide 同步。不传 handle 时与官方一致（立即出现/消失）。 |

## 5. 仍缺项（登记到 `docs/09-known-gaps.md` #6/#7）

1. **合成器路径的起始时刻语义**：Vue 版 WAAPI 调用立即创建动画（浏览器在下一帧提交），
   没有官方 `{start:'commit'|'presented'|'next-frame'}` 的浏览器提交帧对齐、`additive`
   叠加重定向、伪元素（`::backdrop`）的静态 fill 保持、以及 `presentation.ts` 的
   「合成器移动元素的触摸命中校正」（注册表 API 已移植，但本版未把 WAAPI 平移接进去；
   rAF 路径每帧写样式，本身没有 iOS 命中问题）。要求精确到帧的 retarget/叠加时，
   本版会取消动画并切回 rAF 续跑（数值连续、不再走合成器）。
2. **animatedLayout 余量**：`playLayoutFrames`、`glideOf` 的「已滑动元素叠加新位移」账、
   共享起始时刻（本版 `layoutStartFor` 不共享同一批变化的 start，也不处理 block 偏移）、
   可见带（band）滚动区裁剪与 `display:contents` 逐层下钻的完整版、swap/edge 的
   `rideWith` 逐帧联动（本版只把 ride 传入帧函数，不跟 glide 的每一帧耦合）。
   `LayoutChangeSnapshot` 用 Vue 的 flush:pre/post watch 等价替代（无独立组件）。
3. **消费方余量**：SegmentedControl（`useSegmentedSelectionMotion` 1689 行）、AppShell
   rail、TopNav/MegaMenu、MobileNav、Outline 仍用各自组件内动画，未接共享层；
   Carousel 的 `projection`/`paging`/`rubberBand` 仍是同源本地副本（数值一致，
   `themeTempo` 已去重）；BottomSheet 的 `useSheetGestures` 速度弹簧/橡皮筋、
   EdgeTint 动态渐变仍是简化实现；Chat 的触摸焦点接管/Done park/reveal-pan 未移植。
   Lightbox 已完成迁移（`motionEngine.ts` → 共享 animator 适配层）。
4. **主题生成侧的余量**：`motion`（tempo/character/MotionScaleConfig）已接线并生成
   令牌；`reducedMotion:'always'` 未公开（官方同版本恒 `'system'`，不可达）；
   `adaptations` 里的 motion 规则仍属 theme adaptations 裁剪面，不在本模块。
5. 浏览器交互证明 `__tests__/animator.interaction.browser.spec.ts`（Playwright 交互
   harness，非源码）。
6. `composables/keyboardModel.ts` 的 Gboard 常量与 `bezier` 仍是内联副本（数值与
   `motion/android/keyboard.ts`、`motion/bezier.ts` 一致），未改为 import 以降低本波
   回归面；后续可去重。
7. **主题生成侧未接线**（theme 目录不在本任务写入范围）：`theme/themeMotion.ts` 的
   `tempo` 夹取 / duration token 生成 / `data-astryx-reduced-motion` 标记写入、
   `resolveThemeValues` 的 motion 合并仍未移植（`defineTheme` 只接受 `motion?: unknown`
   并裁剪）。**读取侧已就绪**：`themeTempo()` 读 `--_astryx-motion-tempo`（vendor
   theme.css 已写 `1`，消费者/主题可用 CSS 覆盖）、`themeReducesMotion()` 读
   `data-astryx-reduced-motion`（主题写入后自动生效）。因此自定义 tempo 目前只能通过
   CSS 令牌覆盖，`defineTheme({motion:{tempo}})` 尚不生效。

## 6. 测试

| 文件 | 覆盖 |
| --- | --- |
| `motion/spring.test.ts`（17） | 词汇转换/互逆、非法参数、**独立 RK4 数值积分逐点校验**三支闭式解、settleTime、`settlingDuration`、ramp、UIKit legacy |
| `motion/bezier.test.ts`（6） | 端点、linear 恒等、ease-in-out 对称、ease-out 前快后慢、单调、Gboard 曲线 |
| `motion/roles.test.ts`（16） | role 注册（只注册列出的）、CSS 格式/解析互逆、非法值、`parseCssEasing`、主题 tempo（spring 拉伸/duration 缩放/curve 与 fixed role 不变）、`resolveSettleMs`、`data-astryx-reduced-motion` |
| `motion/animator.test.ts`（22） | 确定性时钟下的 spring 落定/中途值/stop/retarget/rebase/atRest/play、真实 rAF `vi.waitFor`、Reduce Motion instant + 200ms 交叉淡化（含 entrance/借用样式表 opacity）、主题 tempo、`animatorFor`；**WAAPI 集成 4 例**（stub `Element.animate`：关键帧烘焙、play 的 opacity、打断取消并切回 rAF、rebase） |
| `motion/animatedLayout.test.ts`（10） | FLIP 滑动（方向/阈值/落定）、未测量 no-op、playLayoutChange、holdLayoutExit 让出空间 + 回调 + release 还原、applyLayoutChangeTransition |
| `motion/math.test.ts`（25） | projection（投影/落点/平手/步数）、decay（静止点与几何级数投影差 <0.2%、值=速度积分、timeToReach/settle）、rubberBand（斜率/互逆/clamp）、paging（落点、velocityFloor、tempo、animatedScroll）、resolveSnapPoint（flick/慢释放/回拉/步数）、progress（progressCurve/mapRange/mapProgress/presentedProgressVelocity）、coast（越界回弹 isTransition、撞边、零速静止） |
| `motion/uikit.test.ts`（6） | 各域表数值抽样、跨表一致性（gestures ↔ longPress/scroll/timing.press）、haptic 表完整、role 注册与幂等 |
| `motion/themeTiming.test.ts`（9） | easedProgress、resolveTiming、声明令牌回退/元素覆盖、readThemeTiming/OrInstant |
| `motion/domTools.test.ts`（11） | 呈现注册表（批量通知/flat-tree 累加/resolve 写入）、inertClone/inertCopy/wrapText/paintedBackground、carryAnimations 无 WAAPI 安全 |
| `motion/reducedMotionPlan.test.ts`（10） | 规划器：不淡化全部立即、进入/退场/仅位移的淡化点、借用样式表 opacity、role entrance/exit、joins、等待落位改 dip |
| `motion/waapi.test.ts`（6） | 能力判定、通道映射、`bakeSamples`（线性曲线 10 帧、曲线细化在容差内、offset 单调、时长 0） |
| `composables/rideKeyboard.test.ts`（7） | 按键盘曲线与 start 骑、非动画/已结束立即落位、Reduce Motion（entrance / dip / instant）、多属性 |
| `BottomSheet/BottomSheet.test.ts` +2 | Gboard show slide 的 reveal ride、hide slide 的骑下 + 一次性提交；iOS 无 guide 的 UIKit spring |
| `Chat/ChatLayout.test.ts` +1 | dock/消息区骑 Gboard slide → 交还布局（lift 提交、translate 归零）→ 落下回位 |
| `Collapsible/Collapsible.animatedLayout.test.ts`（3） | 关闭 FLIP + 留屏离场 + 让出空间；打开 FLIP + 现身；不传 handle 无动画 |
