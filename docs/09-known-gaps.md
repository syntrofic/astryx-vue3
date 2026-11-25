# 已知缺口总表（Known Gaps）

> 最新源码剩余项见 [状态交接](12-status-handover.md) 和 [模板清单](templates.md)。下方 G 编号、统计和验收属于 Wave 14 快照。之后已补齐的能力包括 Markdown 插件、Chat 语音、MediaTheme 测色、SizeContext，以及多个浮层和手势接线。

> 维护者：Lead + 文档代理。更新时间：**2026-11-25（Wave 14 · 收尾最终对齐）**。
> 范围：全库**仍未完成**的能力（不含已实现组件的常规维护）。逐组件的细节以
> `docs/parity/<Name>.md` 与组件 `README.md` 为准；本文件只做**跨组件聚合 + 收口顺序**。
>
> **编号约定**：本表条目编号 `G1…G31` 是稳定缺口 ID；各组件 parity 文档里的
> `TEMP-PENDING（G#：…）` 均指向本表对应行。已就绪子系统但组件尚未接线的 A 类
> 项统一用 `W10-A01…W10-A12`（见 §6），每项都是「无阻塞、可直接接线」。

## 0. 数据来源与口径

| 来源 | 用途 |
| --- | --- |
| `grep -r TEMP-PENDING docs/parity/` | 159 份 parity 文档中 **46 份 / 77 行**含 `TEMP-PENDING`（2026-11-25 清扫前为 **90 份 / 152 行**；逐条去向见 `docs/parity/temp-pending-triage.md`；Wave 14 复核计数） |
| `grep -r TEMP-PENDING packages/core/src/components/*/README.md` | **57 / 106** 个组件 README 含 `TEMP-PENDING`（多为同一条缺口的组件侧登记；已实现组件的 README 随实现刷新） |
| `node scripts/parity/parity-css.mjs` | 104/104 组件 0 ❌；声明面占位见各目录 `parity-css.config.json` 的 `n/aKeys` 说明 |
| `node scripts/audit-contract.mjs` → `docs/AUDIT.md` | 106 目录：6 件套 / 稳定类 / data-* / parity 文档审计（0 阻塞 / 18 提醒） |
| `docs/specs/css/*.json` | 官方 StyleX 声明面（判断「未移植占位」的原始依据） |

**两类 TEMP-PENDING（口径已统一，勿混写）**：

- **A. 组件未接线**：基础设施已移植，组件还没接上。写「已移植，本组件待接线」并指向 `W10-A##`。
- **B. 子系统缺失**：能力本身没移植（菜单手势 hook、命中测量、共享 observer、Resizable、
  SizeContext、Layer 作用域/modal outlet、语音、MediaTheme 自动测色、Markdown 插件、CSS Highlight API 等）。
  写「未移植」并指向 `G#`。

**本轮清扫结果（2026-11-25）**：152 条 TEMP-PENDING 全部分类（A 18 / A2 42 / B 36 / C 56），
其中 **18 条（A 类）已真实实现并删除登记**，**56 条为文档过期或等价实现（C 类）已改写**；
Wave 14 复核后剩余 **77 行**的 `TEMP-PENDING`，每一行都带 `G#` 或 `W10-A##` 依赖编号
（另有 Wave 12–14 收口的 G27/G28/G29/G31 等条目正在从登记中移除）。

## 1. 缺口总表

| # | 子系统 | 受影响组件（主要） | 前置条件 | 预估工作量 | 类型 / 状态 |
| ---: | --- | --- | --- | ---: | --- |
| G1 | **菜单/触摸手势 hooks + 命中测量**（手势内核 `composables/gestures/*` 已落地；仍缺 `useMenuPress`/`useMenuHover`/`useMenuOverflow`/安全三角/`useTouchHitArea`/`useTypeahead`/`useListFocus` 共享化，以及各控件的手势接线） | BreadcrumbItem、CheckboxInput、Switch、DateInput（引擎探测）、DropdownMenu、Overlay、SideNavHeading、TopNav 全家、TreeList、Slider（`sliderTouchController`）、Tokenizer、Toast | 手势内核已就绪 → 逐组件接线；命中带需先落 `composables/hitArea.ts` + `useTouchHitArea.ts` | 5–8 人日 | B/A 混合 |
| G2 | **Tooltip 接线**（组件本体已移植；Button/IconButton 继承、Text/Heading 截断、DialogHeader/DrawerHeader、CheckboxInput/Switch `disabledMessage`、MoreMenu/DropdownMenu、Pagination、**TableHeaderCell 截断焦点提示 / Slider `labelTooltip` 已于 w14 接线**） | 剩余：FileInput/TextInput `statusVariant='tooltip'`、Markdown Copy 按钮、Timestamp hover 卡（**还需 HoverCard 暴露 `useHoverCard` 的 `positionRef`/`interactionRef`/`renderHoverCard` 低层 API + 移植 `formatTooltipLines`**）、Slider 值 tooltip 状态机（delay/hold/焦点门控）、Link tooltip | Tooltip/Layer/HoverCard 已移植；逐组件接线 | 1–2 人日 | A（`W10-A01`，部分收口） |
| G3 | **i18n 接线残余**（`src/i18n` + 31 locale + 61 份 generated-english 已移植；已接线 Breadcrumbs、MetadataList、NumberInput、DialogHeader、DrawerHeader、Stepper/Step、TimeInput、Timestamp、Timer、Chat、Citation、Tokenizer、Calendar、TreeList 等） | 仍用目录内 shim 的 **1 个组件**：PowerSearch（`PowerSearch.i18n.ts`）；`FileInput.i18n.ts` 已降级为无文案的兼容再导出（待 Lead 改 `i18n/runtime.test.ts` 的 import 后删除）；Chat/Citation/Tokenizer/Calendar/TreeList 等仍有目录内英文文案（非 shim 文件） | 用 `useComponentTranslator` + `registerEnglishFallback(generated-english/<Name>)` 替换 shim 并删除 shim 文件 | 1 人日 | A（`W10-A02`） |
| G4 | **自适应呈现 / bottom-sheet 接线**（`useAdaptivePresentation`、`BottomSheet` 已移植） | DropdownMenu、ContextMenu、MoreMenu、Popover、Selector、MultiSelector、TabList(TabMenu)、Tokenizer、PowerSearch、DateInput/TimeInput 触摸表面（TouchTimeField） | 各组件 `presentation` 分支接线；触摸手势类依赖 G1 | 2–3 人日 | A（`W10-A03`） |
| G5 | **共享测量 / 虚拟化残余**（`sharedResizeObserver`/`sharedMutationObserver` 单例、`useEndLaneReserve`、Table 列宽 canvas 测量、CommandPalette scroll owner 接线、`useCutTextOnKeyboardFocus` 截断测量、DateInput monthGeometry 虚拟化、Lightbox pager 测量） | Text/Heading、OverflowList、Tokenizer、Table、CommandPalette、TableHeaderCell、DateInput、Lightbox、PowerSearch | 先落共享 observer/measure 模块（部分组件已接 `scrollOwnerRegistry`，待接线） | 3–4 人日 | B/A 混合 |
| G6 | **动画 / motion 运行时接线**（motion 子系统**已落地**：`packages/core/src/motion/` 的 animator/spring/bezier/reducedMotion/animatedLayout/uikit/waapi；**消费方迁移已在 Wave 13 完成 M1–M8**） | ✅ **消费方迁移已收口（2026-11-25，w13）**：SegmentedControl（首次移植 `useSegmentedSelectionMotion`）、AppShell（`useRailMotion`）、TopNav/MegaMenu（`animatorFor` + `menuOpen` role）、MobileNav（抽屉动画迁共享 animator）、Outline（`reducedMotionFade`）、Carousel（projection/paging/rubberBand/bezier/themeTempo/UIKit 常量全部 re-export 共享实现，`gestures.ts` 1247 → 814 行）、Lightbox（共享 animator 适配层）。**剩余为帧级/合成器语义**（F1–F7，见 `docs/10` P2）：提交帧对齐 / `additive` / 伪元素 fill / `playLayoutFrames` / glide / swap-edge `rideWith` / `presentation.ts` 触摸命中校正 | 帧级语义（需真浏览器+合成器验证手段） | 消费方迁移 ✅ 已收口；帧级语义见 P2 |
| G7 | **软键盘接线残余**（`composables/keyboardHeight` / `useMobileKeyboard` / `keyboardModel` / `keyboardTarget` 已移植；`rideKeyboard`、reveal pan 观测、focus 路由接线仍缺） | Chat（`ChatLayout` lift）、CommandPalette、DateInput、DateTimeInput、PowerSearch、TextInput/TextArea 触摸聚焦 | 逐组件接线键盘 lift/reveal | 2–3 人日 | A/B（`W10-A04`） |
| G8 | **语音 / 口述子系统** | Chat（interim ghost text、CAPS LOCK、音效、`useSpeechRecognition`/`useChatDictation`） | 浏览器 Speech API；`src/` 无对应模块 | 2–3 人日 | B |
| G9 | **Swipe 运行时接线** | ✅ **已收口（2026-11-25）**：`components/Swipe/`（createSwipe/swipeHost/SwipeActionsLayer/useSwipeAction + `swipe.css`）；Item 行根接回 `swipeHostOf().attach` + key 桥 + SwipeActionsLayer（含 deprecated `swipeActions` 路径）；ListItem 经 `swipeWithItemKey` 带上 itemKey；List 的 inline clip 已有。面板 DOM/样式/状态机/释放规则/ARIA/关闭路径等价；输入层已复用 `composables/gestures` 的 `createPan`（含触控板连续滚动）；settle 动画为最小等价（TEMP-PENDING），待共享拖拽路径 `createDragToSnapPoints` 与 motion settle spring 稳定后替换 | — | ✅ 已收口（残余曲线待 G1/G6） |
| G10 | **Resizable** | ✅ **已收口（2026-11-25）**：`components/Resizable/`（utils/model/useResizable/ResizeHandle + `resizable.css`）；`LayoutPanel.resizable` 契约接线（宽度 = `_size`、折叠 `inert`/`aria-hidden` 时序）；**SideNav `resizable` 已接线（w14，测试 2 例通过）**。尺寸/边界/吸附/持久化/百分比基数/键盘/ARIA 等价；pane reveal/slide/overshoot/spring 与折叠焦点离开序列待 motion 接线（TEMP-PENDING）。AppShell 官方无 `resizable` prop（由 slot 内 SideNav 拥有），无需额外接线 | — | ✅ 已收口（残余动效待 G6） |
| G11 | **SizeContext / SizeProvider**（官方 `src/SizeContext`；现有 `IconDefaultSizeContext` 为局部替代） | SegmentedControl、TabList、MoreMenu、Toolbar/TableSelectionToolbar、InputGroup、Icon 尺寸级联、MobileNavToggle | 低风险独立模块 | 1–2 人日 | B |
| G12 | **Layer 作用域与 modal outlet**（`createLayerScopedContext`、`ModalAnnounceProvider`、`LayerDepthProvider`、toast outlet、模态内 live region 路由、移动端 dialog 重挂载） | Text/TextClampContext、Link、FormLayout、InputGroup、Layout、MobileNav、ToastViewport、CommandPalette/Lightbox/Tokenizer/PowerSearch（`useAnnounce` 模态路由）、Icon/Item/RadioList 等 context 复位 | 在 `Layer.vue` 提供 surface 级复位钩子 + 共享 composable；`useAnnounce` 增加模态路由 | 2–3 人日 | B |
| G13 | **非 Gregorian 历法 / Temporal** | Calendar、DateInput、DateRangeInput、DateTimeInput、InternationalizationProvider | ✅ **已收口（2026-11）**：`i18n/calendarMath.ts` + `calendarData.*` 纯 TS 实现 16 种 ECMA-402 历法 + 逐行移植的键入解析器，81 例 `Intl`（ICU）逐日对照；官方无 Temporal 时同样回退 | — | ✅ 已收口 |
| G14 | **Markdown 插件 / CodeLanguage**（`components/CodeBlock/languages` 已落地；Markdown `plugins/` 未移植） | Markdown（plugins、inlinePlugins、codeLanguages、流式）、CodeBlock（language API 接线）、Tokenizer/PowerSearch（语法消费） | 逐块移植官方 `Markdown/plugins/*`（3700+ 行） | 3–4 人日 | B（部分进行中） |
| G15 | **公开 API / 共享模块缺口** | `usePopover`/`useHoverCard`/`useOverlay` 未公开导出、`useImperativeDialog`/`useImperativeAlertDialog` 未导出、`useListFocus`/`useGridFocus`/`useTypeahead`/`useInputContainer` 未共享（多处组件内副本）、`utils/safeUrl` 未抽取、`TooltipPresentInterestContext`/moduleLoader 未移植；新增 `composables/useBusyAnnouncement.ts`、`useDismissSearchOnTouchDrag.ts`、`BottomSheet/SheetConfirmation.vue` 尚未进 barrel（由 Lead 统一加） | 抽取共享模块 + Lead 更新 barrel；`useClickableContainer` 已共享（组件副本待切换） | 2–3 人日 | B/A 混合（`W10-A07`） |
| G16 | **MediaTheme 运行时**（`auto` 测色 / `MediaDarkPage`） | Toast（表面明暗面）、所有 `MediaTheme auto` 场景 | 依赖 DOM 测色（官方 `useAutoMediaMode`） | 1–2 人日 | B |
| G17 | **L5 视觉回归 harness** | 全库 | ✅ **首帧 L5 已建成并全绿（2026-11-25）**：`scripts/parity/parity-visual.mjs`（Playwright，官方 React SSR vs Vue SSR 同源截图，176 组件 / 2422 fixtures，产物 `docs/visual/report.*`）。**交互态维度**（hover / focus-visible / active / disabled / open）由 `scripts/parity/parity-visual-states.mjs` 覆盖（默认 10 个代表组件，2026-11-25 全量复跑 **✅ 623 / ❌ 0 / ➖ 352，10/10 组件通过**，产物 `docs/visual/report-states.*`，方法见 `scripts/parity/README.md` §5.8）；剩余工作 = 把状态矩阵扩到全部浮层/交互组件 | 1 人日（扩面） | 工具（首帧 ✅ / 交互态基线 ✅） |
| G18 | **parity id 归一化加固** | 全库 L2 | ✅ **已收口（2026-11）**：悬空引用按文档顺序映射 `#ref-N`、生成 id 归一化；Banner 撤回的 fixtures 已加回 | — | ✅ 已收口 |
| G19 | **文档债：过期措辞** | 本轮已扫：parity 文档 152→77 行、组件 README 随实现刷新；新增 triage 文档；Wave 14 最终对齐 README/docs/00/docs/06/docs/09/docs/10/docs/11 | 已执行（2026-11-25） | — | ✅ 本轮收口（剩余随各组件接线同步刷新） |
| G20 | **代码缺陷：弹层令牌** | DateRangeInput / DateTimeInput 弹层引用官方不存在的 `--color-surface-raised` / `--radius-overlay` / `--shadow-overlay` | 改用官方等价令牌（`--color-background-surface` / `--radius-container` / `--shadow-high`）或删内联样式 | **0.5 人日** | 待修 bug |
| G21 | **根入口组件导出为 type-only**（历史：`packages/core/src/index.ts` 中组件曾全部为 `export type {...}`，`import {Button}` 报 TS1362） | 全部组件（root barrel 消费者） | ✅ **已收口（2026-11-25）**：`scripts/gen-index.mjs` 已按「值导出 / 类型导出」分别生成，入口现为 `export {AlertDialog} from './components/AlertDialog'` 等值导出；`node scripts/gen-index.mjs --check` → **106 个组件与磁盘一致**；`vite build` 产出可实际导入的 2.05 MB `dist/index.js`（Wave 9 的空壳问题不再复现） | — | ✅ 已收口 |
| G22 | **构建/分发产物不完整**（历史：`dist` 只有空壳 `index.js`、无 CSS；`./styles.css` 指向不存在的文件） | 全部消费者 | ✅ **已收口（2026-11-25）**：`pnpm --filter @syntrofic/core build` 退出码 0，产出 `dist/index.js`（2,053,068 B / 2.05 MB）+ `dist/core.css`（636,378 B / 621 KB）+ 31 个 locale chunk；`./styles.css` → `./dist/core.css` 文件存在 | — | ✅ 已收口 |
| G23 | **复杂容器边缘能力收尾**（PowerSearch/Tokenizer/Chat/Lightbox/BottomSheet；含 Table `contextMenuActions` 聚合注入、Chat `useTriggerMenu` 虚拟锚点、BottomSheet stack/gestures） | 见左 | G1/G5/G6/G12/G3 的组合收口 | 3–5 人日 | B（`W10-A09` 为其中可独立先行项） |
| G24 | DateTimeInput 类型错误（观察项） | DateTimeInput | 2026-11-24 复跑 `vue-tsc` 已 0 error；若复现检查 `CalendarSystem` 重复导入 | — | ✅ 已消失（观察项） |
| G25 | **SideNav / TopNav 移动形态**（`SideNavRenderContext` / `TopNavRenderContext` 消费：drawer/topbar 渲染、`MobileNav` 抽屉内容形态） | ✅ **已接线（2026-11-25，w14）**：`SideNav.vue` 消费 `useSideNavRenderMode()` 的 `topbar` / `drawer` / `drawer-content` 三形态（SideNav 自渲染 MobileNav 抽屉，测试见 `SideNav.test.ts`「P4 接线」）；TopNav 的 `mobile-bar` / `drawer` 与 TopNavItem/TopNavMegaMenuItem 抽屉形态已由 AppShell provider 驱动（`topNavContexts`）。**剩余**：BreadcrumbItem 的移动抽屉自动关闭（`useCloseMobileDrawerOnActivate` 仍未移植） | 移动抽屉自动关闭 hook | 1 人日（仅剩自动关闭） | ✅ 主体已收口（BreadcrumbItem 自动关闭待办） |
| G26 | **CSS Custom Highlight API range 高亮** | CodeBlock（`applyHighlightRanges*` / `cleanupRanges`） | 浏览器 Highlight API；jsdom 需 mock 单测 | 1–2 人日 | B |
| G27 | **DropdownMenu 指针按压打开模型**（真实鼠标按下会打开菜单，但随后的 click 被 popover light-dismiss / 焦点转移关闭；用户看到「闪一下就没了」。官方 `useMenuPress` 的按压保持 / 抑制那一次 click 未移植——G1 的具体表现，由 L5 交互态 `open/pointer` 全部 fixtures 暴露） | DropdownMenu（ContextMenu / MoreMenu 同源风险） | ✅ **指针路径已最小实现（2026-11-25，w12-bugfix）**：打开期间 trigger 写 `popovertarget`（popover invoker，invoker 上的 click 不算 light dismiss）+ 属于本次按压的 click `preventDefault()`（取消 invoker toggle 默认动作），显隐完全由组件状态/受控 prop 决定；受控模式改为 prop 驱动（点击只上报、不本地翻转，官方 `isOpen = isControlled ? controlledIsOpen : internalIsOpen`）。**残余（仍随 G1）**：release-under-finger 选中、`holdEntranceInput` 入场期点击吞噬、`gestureCounter` / press claim 的触摸模型 | 随 G1（触摸按压余量） | ✅ 指针路径已收口（触摸按压模型余量随 G1） |
| G28 | **DropdownMenu 触发器未锚定**（`<Button :ref="setTriggerEl">` 拿到的是组件实例而不是 HTMLElement，`instanceof HTMLElement` 判定把 ref 丢掉 → `triggerEl=null` → Layer 无 anchor、trigger 上没有 `anchor-name`，菜单落在 popover 默认位置（视口右下）） | 全部把 Vue 模板 ref 直接当 Layer/Popover/Tooltip 锚点的组件 | ✅ **已收口（2026-11-25，w12-bugfix）**：新增共享工具 `components/Layer/resolveAnchor.ts`（元素 → `$el` → `defineExpose({el})`，非 Element 一律 null）并从 Layer 入口导出；DropdownMenu 的默认 Button ref、`renderTrigger`/`#trigger` 作用域插槽 ref 全部经它解析；**Layer.vue 对 `anchor` prop 做同款防御**（所有消费方受益）；Popover `#trigger` 的 ref、Tooltip 外部 `anchor` 同类解析。仍未修的**范围外**同类点见 §3 注 | — | ✅ 已收口（同类范围外点在 §3 登记） |
| G29 | **CheckboxInput fine-pointer 按压漆**（官方 press box 表面在鼠标按住时由 `pressFeedback` 控制器补画 `linear-gradient(color-mix(on-surface 10%))`；Vue 版 `paintsFinePointerPress` 恒 false，只靠 `:active` → L5 交互态 `active` 在 indicator 上差 0.14–9.48%（软差异，maxΔ≈26）） | CheckboxInput（所有带 `rowPressSurface` 的按压盒表面同源：Switch / RadioList 等） | ✅ **已收口（2026-11-25，w14-press）**：`CheckboxInput.vue` 组件内最小实现——fine 主指针的主键 `pointerdown` 由行监听写 `data-astryx-press="on"`（释放 `"fading"` 并按主题 exit 淡出），漆仍由同一套 `data-astryx-press` CSS 表达（`pressedAlpha` + `handDown` + `activeFill`/`image` 三层，颜色/时长/曲线/Reduce Motion 逐条照官方）。**残余随 G1**：完整 `boxHold`（pressClaim 长按认领、selectionLock、browserClickWait、clickGuard）未移植；`rowPressSurface`（CheckboxList 行拥有按压）的 fine 指针漆由外层行负责；Switch / RadioList 同源表面未接线 | 随 G1（各组件 ~0.5 人日） | ✅ 已收口（CheckboxInput；残余随 G1） |
| G30 | **`packages/core/package.json` 的 `sideEffects` 缺失 `.ts`**（历史：仅靠副作用生效的 `.ts` 模块在客户端构建时被摇掉，`defaultTranslator.translate ??=` 丢失 → 组件内英文渲染成原始 key） | 全部使用 component translator 的组件 | ✅ **已收口（2026-11-25）**：`packages/core/package.json` 现为 `sideEffects: ['**/*.css','**/*.vue','**/*.ts']`；`pnpm build` 成功，L5 交互态客户端挂载页不再出现原始 key | — | ✅ 已收口 |
| G31 | **Field 组合输入控件在客户端丢失根稳定类**（`useFieldInputStyling` 的 container 对象总是带 `className: undefined`，经 `v-bind="fieldProps"` 落到 Field 根；Vue DOM prop alias 把 `className` 当 `class` property 写回，`el.className = undefined` 在客户端把已合并的 `astryx-field` / `astryx-field--with-gap` 整体清空。SSR 不受影响 → 首帧 L5 全绿，L5 交互态首次暴露：TextInput hover/active 直接「交互计划不可比」、focus-visible 差 14–29%） | 全部 Field 组合输入（客户端渲染）：TextInput、TextArea、NumberInput、TimeInput、Selector、MultiSelector、ComplexSelector、DateInput/DateRangeInput/DateTimeInput 等 | ✅ **已收口（2026-11-25，w12-bugfix）**：① `fieldParts.ts` 的 `container` 只输出有值的键；② Field 显式声明并合并 `className` prop（`FieldProps.className`，与 `themeProps('field')` / 内部修饰类用数组合并，两个根分支都覆盖）——Vue 不再把 `className` 当 DOM prop 写回。回归单测：Field 客户端挂载保留稳定类、TextInput `.astryx-field` 不被清空 + `containerClassName` 合并 | — | ✅ 已收口 |

> 合计（不含进行中项）：**约 24–34 人日**（G21/G22/G28/G29/G30/G31 已于 2026-11-25 收口，G27 指针路径收口、
> 触摸余量随 G1；G6 消费方迁移已完成，余量仅为帧级语义 F1–F7）。范围外、不计划移植：`@astryxdesign/cli` 全部功能、
> StyleX 构建插件、Storybook/官方文档站、Vibe 测试。

## 2. 建议收口顺序

排序原则：**先低成本高收益的「接线类」（A 类），再攻缺失子系统（B 类），最后工具与文档债**；
有依赖关系的先落地被依赖项。

| 批次 | 内容 | 理由 |
| --- | --- | --- |
| **P0（下一轮，~3–5 天）** | G20 弹层令牌 → `W10-A01` Tooltip 残余 → `W10-A02` i18n 残余 → `W10-A03` adaptive → `W10-A07` 共享 hooks → G11 SizeContext → G12 Layer 作用域/modal outlet | 低成本、用户可感知的接线类；G21/G22 已收口，根入口与构建可直接消费 |
| **P1（~2–3 周）** | G1 菜单手势/命中测量 → `W10-A04` 软键盘 → `W10-A11` 手势宿主 → G5 共享测量 → G6 帧级语义（消费方迁移已完成）→ `W10-A10` 移动形态剩余 → G23 容器边缘 | G1 是所有触摸交互的总开关；G5 是多个组件体验差的共同原因；G6 只剩合成器/帧级语义 |
| **P2（与 P1 并行/收尾）** | G8 语音、G14 Markdown 插件、G16 MediaTheme、G15 公开 API、G26 CSS Highlight API | 领域内独立、影响面相对集中 |
| **P3（工具/文档）** | G17 交互态状态矩阵扩面、G19 文档同步刷新 | 首帧/交互态基线已建立；扩面可防止后续回归，文档随接线同步 |

**验收口径**：每个缺口收口后必须（a）组件 vitest 用例覆盖新行为；（b）`parity:dom`/`parity:css` 不新增 ❌；
（c）删除对应 `TEMP-PENDING` 登记并把本表行标记 `✅ 已收口（日期）`；（d）`audit:contract` 0 阻塞项。

## 3. 本轮已收口（2026-11-25 TEMP-PENDING 清扫）

以下能力本轮已真实实现或确认等价，对应 parity 文档的 `TEMP-PENDING` 已删除/改写：

| 子系统 / 能力 | 已移植 / 接线位置 | 验证 |
| --- | --- | --- |
| Tooltip 接线：Text/Heading 截断 tooltip | `Text/TruncationTooltip.vue` 直接组合 `<Tooltip anchor placement>`（sibling 模式，`is-default-open` 交接首次交互） | Text/Heading 测试 + Tooltip 单测；L2 不变 |
| Tooltip 接线：DialogHeader / DrawerHeader close 按钮 | `DialogHeader.vue`/`DrawerHeader.vue` 透传 `tooltip`，Button 输出官方同形 `aria-describedby` + 惰性 `<template>` 哨兵 | Dialog/Drawer 测试 + L2 |
| Tooltip 接线：CheckboxInput / Switch `disabledMessage`（CheckboxList/CheckboxListItem 经 CheckboxInput 继承） | 复用 `components/Tooltip`：SSR/水合首帧 VisuallyHidden 承载 id（CheckboxInput）或层 id 即 describedby（Switch），水合后 hover/focus 打开 | 新增 2 条单测（打开态 + describedby） |
| Tooltip 接线：MoreMenu / DropdownMenu trigger tooltip | DropdownMenu 按官方 `tooltip={isOpen ? undefined : button.tooltip}` 透传；`MoreMenu/InertTemplate.ts` 删除 | MoreMenu/DropdownMenu L2 26/26 ✅ |
| Tooltip 接线：Pagination 上/下一页/首/末页 | 启用态透传 `tooltip`，禁用不传 | Pagination 测试 + L2 |
| i18n 接线：Breadcrumbs / MetadataList / NumberInput / DialogHeader / DrawerHeader / Stepper / Step / TimeInput / Timestamp / Timer | `useComponentTranslator` + `registerEnglishFallback(generated-english/<Name>)`；删除 `Stepper/translations.ts` | 各组件测试（193 cases）+ L2/L3 无回退 |
| 非 Gregorian 历法（G13） | `i18n/calendarMath.ts` 等纯 TS 实现 | 81 例 ICU 对照 |
| parity id 归一化（G18） | 悬空 id `#ref-N` 映射 | docs/06 + `normalize.test.mjs` |
| **Swipe 子系统（G9）** | `components/Swipe/`：`createSwipe` / `swipeHost` / `SwipeActionsLayer` / `useSwipeAction` + 释放规则纯函数；Item/ListItem 接线 | Swipe 24 例 / Item 43 例 / List 12 例 / ListItem 18 例；L2 无回退 |
| **Resizable 子系统（G10）** | `components/Resizable/`：`useResizable` / `ResizeHandle` / `percent`·`pixel` / model（解析·夹取·持久化·ARIA）；LayoutPanel.resizable 契约 | Resizable 23 例；LayoutPanel 契约用例；L2/L3 无回退 |

### 3.1 w12 交互态功能性 bug 修复（2026-11-25）

| 项 | 位置 | 验证 |
| --- | --- | --- |
| **G28 锚点解析** | `components/Layer/resolveAnchor.ts`（新，Layer 入口导出）；`DropdownMenu.vue`（默认 Button ref / renderTrigger / 作用域插槽 ref）、`Layer.vue`（anchor prop 防御）、`Popover.vue`（#trigger ref）、`Tooltip.vue`（外部 anchor） | L5 交互态 DropdownMenu：`open` 从「浮层未锚定（Vue 侧 1262×1174）」变为两侧同尺寸、同位置、浮层都出现 |
| **G27 指针按压模型（指针路径）** | `DropdownMenu.vue`：打开期间 trigger 写 `popovertarget`（invoker）+ 本次按压的 click `preventDefault()`；受控模式改为 prop 驱动 | L5 交互态 `open/pointer` 34 条里 pointer 变体不再「闪一下就关」；`controlled-open` 与官方一致保持打开 |
| **G31 Field 组合根稳定类** | `Field/fieldParts.ts`（container 只输出有值键）、`Field/Field.vue` + `Field.types.ts`（显式 `className` prop 合并）、`TextInput.test.ts` 回归用例 | L5 交互态 TextInput 104 ❌ → 0 ❌；`parity:dom` 不回退 |
| **G29 CheckboxInput fine-pointer 按压漆**（w14-press） | `CheckboxInput.vue`：行监听 fine 主指针的主键 `pointerdown`/释放，写官方同一属性 `data-astryx-press`（`on` → `fading` → 移除，主题 exit 时长 + Reduce Motion 立即结束；`rowPressSurface`/禁用/非主键/触摸不接管）；CSS 补官方三层漆（`interactionOverlayStyles.pressedAlpha`、`indicatorPressPaintStyles.handDown`、`activeFill`/`image`）。未改共享 `composables/pressFeedback`、未新增依赖、未放宽阈值 | L5 交互态 CheckboxInput `active` 14 ❌ → 0 ❌（单跑 77 条：**✅ 57 / ❌ 0 / ➖ 20**，`active` 19/19 差异率 0.000%）；vitest 26 例（新增 4 例按压漆用例） |
| **连带修复：MoreMenu 受控误判** | MoreMenu 是 Boolean prop（未传 → `false`），透传给 DropdownMenu 的 `isMenuOpen` 被当成「受控关闭」→ 无 `isMenuOpen` 的 MoreMenu 点击永远打不开（G27 受控语义修正后暴露，`MoreMenu.test.ts` 交互用例捕获）。修法：`withDefaults({isMenuOpen: undefined})` 保留非受控语义 | `vitest run MoreMenu` ✅ |
| **顺带：菜单打开态视觉（L5 交互态新暴露）** | ① `DropdownMenu.vue`：`.astryx-button.astryx-dropdown-menu__trigger-open[data-variant]` 复合选择器让 triggerOpen 的按压叠层压过 Button `:hover`/`:active`（原先打开态触发器偏亮 12/255）；② `DropdownMenuItem.vue`：补官方 `focusOutlineStyles.focusVisible`（行自身 `:focus-visible` 标准焦点环，原只有 `:focus` 叠层）——四个菜单行组件共用该规则 | L5 交互态 DropdownMenu `open`/`active` 的强差异（缺焦点环）与软差异（触发器底色）消失 |

**L5 交互态前后数字（`parity:visual:states`）**：

| 组件 | 收口前 | 收口后 |
| --- | --- | --- |
| DropdownMenu | ❌ 47（hover 1 / active 15 / open 31） | **❌ 0**（默认矩阵 86 条：83 ✅ / 0 ❌ / 3 ➖；单独跑 43 条亦 0 ❌） |
| TextInput | ❌ 104（hover 35 / focus-visible 34 / active 35） | **❌ 0**（141 条：105 ✅ / 0 ❌ / 36 ➖） |
| TextArea | —（未进基线） | **❌ 0**（90 条） |
| Selector / DateInput（w13 已修） | ❌ 11 / ❌ 5（本轮首次纳入状态矩阵） | **Selector ❌ 11 → 0**（secondary/ghost 的 focus 环 offset 方向、`:active` pressed 叠层、打开态「选中项覆盖 trigger」+ Popover surface + Teleport 后尺寸类失效）；**DateInput ❌ 5 → 0**（`inputDisabledFocusStyles.inputFocusRing` 的覆盖方向用复合选择器表达，忙碌字段 hover 阴影/禁用焦点环回正）。均为组件内 CSS/测量修复，未改共享层、未放宽阈值；详见 `docs/parity/{Selector,DateInput}.md` 的「L5 交互态修复记录」 |
| CheckboxInput（w14 已修，G29） | ❌ 14（全部 `active`） | **❌ 0**（单跑 77 条：✅ 57 / ❌ 0 / ➖ 20，组件 1/1 通过；`active` 从 14 ❌ 变为 19/19 ✅ / 0.000%） |
| 首帧 `parity:visual` 全量 | ✅ 2371 / ❌ 0 / ➖ 51（173/176） | ✅ 2371 / ❌ 0 / ➖ 51（173/176，不回退） |
| 默认 10 组件汇总 | ✅ 458 / ❌ 165 / ➖ 352（7/10） | **✅ 623 / ❌ 0 / ➖ 352（10/10）**（w12 收口后 ✅ 609 / ❌ 14 / ➖ 352、9/10；w14 修掉 CheckboxInput 的 14 条 `active` 后，**2026-11-25 全量复跑实测 ✅ 623 / ❌ 0 / ➖ 352、10/10**，见 `docs/visual/report-states.md`） |

**G28 同类点（Wave 13 已收口）**：

- `TopNav/useTopNavPanel.ts` / `SideNav/sideNavHeadingPopover.ts` 的 `setAnchorEl` 已改用 `resolveAnchor`
  （`anchorEl = resolveAnchor(el)`）；`triggerEl` / `panelEl` 仍只接受原生 `HTMLElement`（它们不是 Layer 锚点，
  由组件自己的面板定位消费，自定义 link 组件场景下与官方一致地回退）。
- `ContextMenu.vue` 的 `setTriggerEl` 同写法，但 `triggerAs` 只接受 `'div' | 'span'`、锚点是原生
  `cursorAnchorEl` span，当前无实际影响（保持原样）。
- `MultiSelector.vue` / `SelectorControl.vue` / `BaseTypeahead.vue` / `DateInput/*` / `Slider.vue` /
  `Switch.vue` / `CheckboxInput.vue` / `FileInput.vue` 等的锚点都是原生模板 ref，不涉及实例解析。

**G29 说明（已收口，2026-11-25 w14-press）**：根因不是「颜色不对」，而是官方 press box 表面的
fine 指针按压**由共享控制器写 `data-astryx-press`**（`paintsFinePointerPress` = 表面拥有
`data-astryx-press-box`），Vue 的 `composables/pressFeedback` 控制器只在 coarse 主指针下写该属性
（fine 指针交给 `:active`），而本组件 CSS 又缺官方三层漆（`pressedAlpha` / `handDown` /
`activeFill`+`image`）的变量声明 → indicator 上完全少一层按压漆。修法：**不改共享控制器**（其依赖的
`utils/boxHold.ts` 一整套共享层仍未移植），在 `CheckboxInput.vue` 内做组件内最小实现——行监听
fine 主指针的主键按压并写同一属性（释放 `fading` + 主题 exit 淡出 / Reduce Motion 立即结束），
漆由同一套 CSS 画。**残余（随 G1）**：完整 `boxHold` 的 `pressClaim` 长按认领、`selectionLock` /
`browserClickWait` / `clickGuard`（iOS 长按补 click 与选择锁）、`pressHeld` / `pressGroupItem` /
`menuPressMarker` 未移植；`rowPressSurface`（CheckboxList 行拥有按压）的 fine 指针漆由外层行负责；
Switch / RadioList 等同样拥有 press box 的表面各需同款接线。

### 3.2 P4 接线批次（2026-11-25，w14-wiring）

| 项 | 位置 | 验证 |
| --- | --- | --- |
| SideNav `resizable`（W10-A12） | `SideNav/SideNav.vue`（`useResizable` + wrapper + `ResizeHandle`）、`SideNav.types.ts` | SideNav 31 例；`vue-tsc` 0 |
| SideNav 移动形态（W10-A10） | `SideNav/SideNav.vue`（topbar/drawer/drawer-content）、`AppShell/AppShell.vue`（sideNav-only 自动抽屉） | SideNav 31 + AppShell 23 例 |
| Pagination `input` / `pageSizeOptions`（W10-A08） | `Pagination/Pagination.vue`（NumberInput + Selector） | Pagination 17 例 |
| i18n shim 替换（W10-A02，部分） | Carousel / CommandPalette / Selector / FileInput / DateInput（新增 `DateInput.strings.ts`、`CommandPalette.text.ts`、`FileInput.format.ts`） | 45 / 55 / 49 / 51 / 132 例 |
| TableHeaderCell 截断 tooltip（W10-A01） | 新增 `Table/useCutTextOnKeyboardFocus.ts` + `TableHeaderCell.vue` sibling Tooltip | TableHeaderCell 6 例 |
| Slider `labelTooltip`（W10-A01） | 既有 `Slider → Field → FieldLabel → InfoTip` 路径确认 + 单测 | Slider 71 例 |

## 4. 已收口、仅需刷新文档的条目（文档债）

以下子系统**已移植**，parity 文档/README 里的旧措辞「未移植」本轮已改写（勿再按缺失排期）：

| 子系统 | 已移植位置 | 旧措辞示例（已修） |
| --- | --- | --- |
| Tooltip / InfoTip / Layer / HoverCard | `components/Tooltip`、`InfoTip`、`Layer`、`HoverCard` | 「Tooltip 子系统未移植」「Tooltip 落地后补」 |
| i18n / InternationalizationProvider | `src/i18n` + `components/InternationalizationProvider` | 「i18n 子系统未移植」「Provider 尚未落地」 |
| List / ListItem / Item / TreeList / ContextMenu | 各自 `components/*` | 「List（Tier 4）未移植」「TreeList 组件未移植」「ContextMenu 未移植」 |
| useClickableContainer / pressFeedback / useFocusAcrossSwap / useBusyAnnouncement / scrollOwnerRegistry | `composables/` | 「待共享 composables 合并」 |
| motion 子系统（animator/spring/bezier/reducedMotion/animatedLayout） | `packages/core/src/motion/` | 「motion 未移植」 |
| 手势内核（GestureRecognizer/Pan/Pinch/Swipe/Tap/…） | `composables/gestures/` | 「手势子系统未移植」 |
| Resizable 之外的手势类 UI 资产：ScrollableArea/useScrollableArea | `composables/scrollGeometry*`、`useScrollableArea` | 「等待共享测量」 |

> 另经源码核实：官方 `RadioList` **没有** collection/受控组模式（与 `CheckboxList` 不同），
> 不存在「RadioListItem collection 模式」缺口；不要把它当未完成项排期。

## 5. 无法确认 / 环境限制

- **L5 视觉一致性**：官方 Storybook 页面不可离线抓取；`parity:visual.mjs` 以官方 React 同源 SSR 截图替代
  （首帧，已全绿）；交互态由 `parity-visual-states.mjs` 在两侧客户端挂载页面上逐像素比较
  （默认 10 个代表组件，open 状态只覆盖 `OPEN_REGISTRY` 登记的浮层组件，见 `scripts/parity/README.md` §5.8）。
- **非 Gregorian 历法**：运行时无 `Temporal`，以纯 TS 实现 + ICU 对照单测覆盖，端到端浏览器行为需人工抽查。
- **软键盘 / 语音 / 触摸手势**：jsdom 无真实键盘高度、Speech API 与多点触控；只能做 SSR/结构级与单元级验证，
  真机行为需人工验收。
- **官方 `astryx.css` 版本升级**：升级 `@astryxdesign/*` 后必须重跑 vendor/extract/parity 并复核 `docs/03` 数字。

## 6. 已就绪子系统 / 待接线 backlog（W10-A）

每条都**无前置阻塞**，可直接接线；完成后删除对应 `TEMP-PENDING（W10-A##）` 并更新本表。

| ID | 内容 | 已就绪的依赖 | 受影响组件 |
| --- | --- | --- | --- |
| W10-A01 | Tooltip/HoverCard 残余接线（**部分收口**：TableHeaderCell 截断焦点提示、Slider `labelTooltip` 已接线，2026-11-25） | `components/Tooltip`、`HoverCard`、`Layer` | 剩余：FileInput/TextInput `statusVariant='tooltip'`、Markdown Copy、Timestamp hover 卡、Slider 值 tooltip 状态机、Link tooltip |
| W10-A02 | i18n shim 替换（**大部分收口**：Carousel / CommandPalette / Selector / FileInput / DateInput 已替换，2026-11-25） | `src/i18n` + `generated-english/*` | 剩余：PowerSearch、Chat、Citation、Tokenizer、Calendar、TreeList（另 `FileInput.i18n.ts` 仅作兼容再导出） |
| W10-A03 | adaptive/bottom-sheet 接线 | `useAdaptivePresentation`、`BottomSheet` | DropdownMenu、ContextMenu、MoreMenu、Popover、Selector、MultiSelector、TabList(TabMenu)、Tokenizer、PowerSearch、TimeInput TouchTimeField |
| W10-A04 | 软键盘接线 | `composables/keyboard*`、`useMobileKeyboard` | Chat、CommandPalette、DateInput、DateTimeInput、PowerSearch、TextInput/TextArea |
| W10-A05 | 共享测量接线 | `composables/scrollOwnerRegistry`、`scrollGeometry` | CommandPalette scroll owner、OverflowList、Text/Heading（G5 补齐后） |
| W10-A06 | motion 接线 | `packages/core/src/motion/*` | ✅ 消费方迁移（w13）：SegmentedControl、AppShell、TopNav/MegaMenu、MobileNav、Outline、Carousel、Lightbox、Collapsible（`animatedLayout` 已接线）；剩余：TreeList `animatedLayout`、FieldStatus 入场、Toast 退场、`popoverOverlap` 叠压、BottomSheet EdgeTint；帧级语义见 `docs/10` P2 |
| W10-A07 | 共享 hooks 抽取/切换 | `composables/useClickableContainer`、`useFocusAcrossSwap`、`useBusyAnnouncement` | SegmentedControl、TabList、Toolbar、Calendar（`useListFocus`/`useGridFocus` 副本）、ClickableCard/SelectableCard、FieldLabel |
| W10-A08 | Pagination 补充呈现 | ✅ **已收口（2026-11-25，w14-wiring）**：`input` 变体走 NumberInput、`pageSizeOptions` 走 Selector | — |
| W10-A09 | Table `contextMenuActions` 注入 + PowerSearch NestedEditor | `ContextMenu`、`TreeList` | TableCell/TableHeaderCell、PowerSearch |
| W10-A10 | SideNav/TopNav 移动形态 | ✅ 已接线（w14）：`SideNav` 消费 `SideNavRenderContext`（topbar/drawer/drawer-content，测试通过）；TopNav `mobile-bar`/`drawer` 与 Item/MegaMenuItem 已由 AppShell provider 驱动 | 剩余：BreadcrumbItem 移动抽屉自动关闭 |
| W10-A11 | 手势宿主接线 | `composables/gestures`（Pan/Swipe/Tap recognizer） | Toast（pan 关闭）、Slider（`sliderTouchController`）、Item（Swipe 交互）、Lightbox pager |
| W10-A12 | Resizable 接线 | ✅ **已收口（2026-11-25，w14）**：`components/Resizable` + `useResizable` 落地；`LayoutPanel.resizable` 已接线；SideNav `resizable` 已接共享 Resizable（配置/region 两形态 + ResizeHandle + 折叠冲突合并，测试 2 例）。AppShell 官方无 `resizable` prop（由 slot 里的 SideNav 拥有） | 全部收口 |

## 7. 维护规则

1. 新增缺口条目：写清「子系统 / 受影响组件 / 前置条件 / 预估工作量 / 类型（A 未接线 或 B 子系统缺失）」，
   并分配 `G#` 或 `W10-A##` 编号；parity 文档引用编号而不是自由文本。
2. 收口缺口：删除对应组件 parity 文档与 README 的 `TEMP-PENDING` 行，并把本表行标记
   `✅ 已收口（日期）` 或删除；同步 `docs/parity/temp-pending-triage.md` 的状态。
3. `docs/04`（生成物）不会反映本表状态；状态以本表 + `docs/05` 进度日志为准。
4. 本文件只写「还没做」；已完成能力写进 `docs/05`、组件 parity 文档与本文件 §3。

## 范围决策（2026-11-25，用户确认）

**验收标准 = 数学一致（公式/常量/算法/纯函数）+ 五道自动门禁全绿**（typecheck / vitest / L2 / L3 / L5 首帧）。因此以下 G 类条目**标记为「范围外，已接受」**，不再作为交付阻塞项：

- 真机手势手感（iOS 惯性曲线、触控延迟、浏览器事件合并频率差异）
- 键盘/输入法在真机上的行为（ride 动画的逐帧质感、reveal pan 回放）
- 语音输入（`useSpeechRecognition` 的平台能力）
- `CSS Highlight API` 的 range 模式（与官方 SSR 的 span 路径视觉等价，DOM 不同）
- `Temporal` 依赖的历法边界（已用纯 TS 算法实现并交叉验证）

保留为「待办」的只有：**数学/算法尚未移植的部分**（如手势 arena 的仲裁算法、motion 积分器未接线的组件）与 **W10-A 待接线清单**。
