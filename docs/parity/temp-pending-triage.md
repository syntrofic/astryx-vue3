# 临时待办（原临时标记扫描）全量分类清单（152 条，2026-11-25）

> 生成方式：以 2026-11-25 清扫前的 `grep -rn 临时待办 docs/parity/*.md`（152 条）为基线，
> 逐条给出分类与去向。清扫后的实时计数：`grep -rc 临时待办 docs/parity/*.md`
> = **46 份 / 77 行**（Wave 14 复核；清扫前 90 份 / 152 行）。
>
> 分类口径（与 `docs/09-known-gaps.md` §0 一致）：
>
> - **A（18 条）可立即实现且已实现**：工具/子系统就绪，本轮真实接线并补充单测（删除登记）。
> - **A2（42 条）子系统已就绪、待接线**：无前置阻塞，归属 W10-A## backlog；保留 `临时待办` 但已带编号。
> - **B（36 条）依赖未移植子系统**：写明 `G#` 依赖编号 + 前置条件 + 归属波次（docs/09 P1/P2）。
> - **C（56 条）文档过期 / 等价实现**：能力已实现或为代码复用债/历史说明，已改写或删除登记。
> - **D（0 条）**：本轮未发现「官方本身未实现/不可测」类残留；历史不可测项（非 Gregorian 历法）
>   已由纯 TS 实现 + 单测覆盖，见 docs/09 G13。
>
> 每条的「原条目」取自清扫前快照；`文件:行` 为**清扫前**行号（文档已改写，行号会漂移）。

## 汇总

| 分类 | 条数 | 处理 |
| --- | ---: | --- |
| A 可立即实现（已实现） | 18 | 真实接线 + 测试，删除 临时待办 |
| A2 子系统已就绪、待接线 | 42 | 保留 临时待办，标注 `W10-A##`（docs/09 §6） |
| B 依赖未移植子系统 | 36 | 保留 临时待办，标注 `G#` + 前置条件 + 波次（docs/09 §1/§2） |
| C 文档过期 / 等价实现 | 56 | 改写或删除登记，不再计入实时计数 |
| D 不可测（官方未实现/环境限制） | 0 | — |
| **合计** | **152** | 实时剩余 **77** 行（每行均有明确依赖编号） |

## A. 可立即实现（本轮已实现，18 条）

| ID | 原位置 | 原条目摘要 | 分类 | 处理 / 实现落点 |
| --- | --- | --- | --- | --- |
| TP-009 | Breadcrumbs.md:37 | 1. **i18n（临时待办 InternationalizationProvider）**：`label` 默认值硬编码官方 | A | Breadcrumbs i18n 已接线 <br>`Breadcrumbs.vue` |
| TP-050 | Dialog.md:38 | 4. **DialogHeader 的 close 按钮 tooltip marker**：官方 `Button tooltip` 会渲染 Tooltip 的 `<temp… | A | DialogHeader tooltip 已对齐（Button Tooltip） <br>`Dialog.vue/DialogHeader.vue` |
| TP-051 | Dialog.md:39 | 5. **i18n close 文案**：官方 `@astryx.dialog.close` 走 translator；Vue 版固定英文 "Close"（TEMP-PEN… | A | Dialog i18n 已接线 <br>`DialogHeader.vue` |
| TP-053 | DialogHeader.md:31 | 2. i18n：close 文案固定英文（临时待办）。 | A | DialogHeader i18n 已接线 <br>`DialogHeader.vue` |
| TP-055 | DrawerHeader.md:25 | 2. i18n close 文案固定英文（临时待办）。 | A | DrawerHeader i18n 已接线 <br>`DrawerHeader.vue` |
| TP-087 | NumberInput.md:11 | 4. **i18n（临时待办）**：固定 `'en'`（`Invalid number` / `Increment {label}` / `Decremen… | A | NumberInput i18n 已接线 <br>`NumberInput.vue` |
| TP-093 | Pagination.md:13 | 3. **临时待办 Tooltip**：启用态上一页/下一页在官方会带 tooltip 并在 DOM 渲染 | A | Pagination Tooltip 已接线 <br>`Pagination.vue` |
| TP-125 | TimeInput.md:12 | 5. **i18n（临时待办）**：固定 `'en'`（placeholder "Select a time"、聚焦提示 "e.g., 2:30 PM"/"… | A | TimeInput i18n 已接线 <br>`TimeInput.vue` |
| TP-126 | Timer.md:8 | 1. **i18n（临时待办）**：官方 `useLocale()` 读 InternationalizationProvider；Vue 共享 i18n … | A | Timer i18n/locale 已接线 <br>`Timer.vue` |
| TP-128 | Timestamp.md:10 | 3. **i18n（临时待办）**：固定 `'en'`（`relativeLabel` = "{relative}, {date}"、`detailsLab… | A | Timestamp i18n 已接线 <br>`Timestamp.vue` |

## A2. 子系统已就绪、待接线（42 条；依赖见 docs/09 §6）

| ID | 原位置 | 原条目摘要 | 分类 | 处理 / 依赖 |
| --- | --- | --- | --- | --- |
| TP-008 | BreadcrumbItem.md:64 | 4. **`AppShell` 移动抽屉自动关闭（临时待办）**：`useCloseMobileDrawerOnActivate` | A2 | W10-A10 移动抽屉自动关闭 hook |
| TP-017 | Chat.md:88 | 4. **软件键盘（部分落地，临时待办）**：`Chat/useChatKeyboard.ts` 已移植 lift 子集—— | A2 | W10-A04 软键盘接线 |
| TP-036 | CommandPalette.md:28 | scroll owner（hover 不滚动）；仍为 `临时待办`（官方共享测量未移植）。 | A2 | W10-A05 scrollOwnerRegistry 已落地，待接线 |
| TP-038 | CommandPalette.md:41 | 6. **软键盘（临时待办）**：共享键盘抽象已移植（`composables/keyboardHeight` / | A2 | W10-A04 软键盘接线 |
| TP-039 | CommandPaletteFooter.md:19 | （`CommandPalette.i18n.ts`，临时待办：i18n 子系统未移植）。 | A2 | W10-A02 i18n shim 替换 |
| TP-044 | DateInput.md:46 | 14. **软键盘（临时待办）**：共享键盘抽象已移植（`composables/keyboardHeight` / | A2 | W10-A04 软键盘接线 |
| TP-059 | FieldLabel.md:31 | 5. **description 点击转发**（临时待办 共享 hooks）：官方 `useInputContainer` → | A2 | W10-A07 共享 hooks |
| TP-061 | FieldStatus.md:13 | 1. **入场动画实现**（临时待办 motion）：官方 `useEntryAnimation` 用 StyleX 原子类 + 哈希 | A2 | W10-A06 motion 已落地，入场动画待接线 |
| TP-064 | FileInput.md:109 | - **`statusVariant='tooltip'`**：Vue 版仍未渲染可聚焦状态按钮与 tooltip 表面（临时待办， | A2 | W10-A01 Tooltip 变体接线 |
| TP-065 | FileInput.md:126 | 保证既有调用向后兼容。仍是 临时待办：`FileInput.i18n.ts` 的英文文案 shim 未换成 | A2 | W10-A02 i18n shim 替换 |
| TP-088 | Outline.md:87 | 2. **按压释放淡出动画未内联（临时待办）**：官方 | A2 | W10-A06 motion 已落地，按压淡出待接线 |
| TP-091 | Pagination.md:11 | 1. **临时待办 NumberInput**：`input` 变体回退为 `none`。 | A2 | W10-A08 NumberInput input 变体 |
| TP-092 | Pagination.md:12 | 2. **临时待办 Selector**：`pageSizeOptions` 忽略。 | A2 | W10-A08 Selector pageSizeOptions |
| TP-098 | PowerSearch.md:171 | 2.1 **软键盘（临时待办）**：共享键盘抽象已移植（`composables/keyboardHeight` / | A2 | W10-A04 软键盘接线 |
| TP-099 | PowerSearch.md:183 | `TreeList` 组件未移植 → 编辑器对 `nested` operator 显示 临时待办 占位。 | A2 | W10-A09 TreeList 已移植，NestedEditor 待接线 |
| TP-104 | SideNav.md:19 | 4. **临时待办 AppShell/MobileNav**：`SideNavRenderContext` 恒 `'default'`， | A2 | W10-A10 SideNav 移动形态待接线 |
| TP-117 | TableCell.md:14 | - 临时待办：`contextMenuActions` 接受但不注入菜单包裹层（ContextMenu 未移植）；截断 tooltip 不接线。 | A2 | W10-A09 Table contextMenuActions 注入 |
| TP-122 | TextInput.md:8 | 1. **statusVariant='tooltip'（临时待办 Tooltip 集成）**：官方把状态图标渲染为可聚焦 `<button aria-la… | A2 | W10-A01 TextInput statusVariant tooltip |
| TP-123 | TextInput.md:9 | 2. **disabledMessage tooltip（临时待办 Tooltip）**：接受 `disabledMessage` prop，但不渲染 to… | A2 | W10-A01 TextInput disabledMessage tooltip |
| TP-124 | TimeInput.md:8 | 1. **TouchTimeField（底部弹层时间轮盘）未移植（临时待办）**：`presentation`/`nativePicker` 接受但不切换表… | A2 | W10-A03 adaptive/bottom-sheet（TouchTimeField） |
| TP-127 | Timestamp.md:8 | 1. **hover 卡片（临时待办 HoverCard/Layer）**：官方 `hasTooltip`（默认 true）为相对格式挂 lazy Hove… | A2 | W10-A01 Timestamp hover card 接线 |
| TP-130 | Toast.md:28 | 5. **手势宿主未移植（临时待办）**：官方 `PanGestureRecognizer`/`useGestureRecognizer` | A2 | W10-A11 手势宿主接线（Toast pan） |
| TP-149 | TreeList.md:38 | - **`animatedLayout`**：官方布局动画句柄，Vue 版接受类型但不读取（见 临时待办）。 | A2 | W10-A06 motion 已落地，animatedLayout 待接线 |

## B. 依赖未移植子系统（36 条；依赖编号见 docs/09 §1，波次见 §2）

| ID | 原位置 | 原条目摘要 | 分类 | 处理 / 依赖 |
| --- | --- | --- | --- | --- |
| TP-006 | BreadcrumbItem.md:61 | 2. **`useMenuPress`（临时待办）**：按住滑过行选中/触摸按下反馈未移植。 | B | G1 useMenuPress 菜单手势 hook |
| TP-007 | BreadcrumbItem.md:62 | 3. **`useMenuOverflow`（临时待办）**：菜单触摸滚动测量未移植；CSS 的 | B | G1 useMenuOverflow 测量 |
| TP-016 | Chat.md:79 | 3. **触发菜单 UI（临时待办，依赖前置子系统）**：`ChatComposerInput` 的 | B | G23 useTriggerMenu/虚拟锚点 |
| TP-018 | Chat.md:98 | 5. **语音子系统（临时待办）**：interim ghost text（`data-astryx-dictation-interim` | B | G8 语音子系统 |
| TP-029 | CodeBlock.md:8 | **CSS Highlight API（range 模式）仍为 临时待办** | B | G26 CSS Highlight API range 高亮 |
| TP-037 | CommandPalette.md:31 | （`composables/useAnnounce` 的既有 临时待办）。影响：模态内读屏播报位置与官方 | B | G12 modal live region 路由 |
| TP-040 | CommandPaletteInput.md:31 | Vue 版走页面级 polite 通道（沿用 `composables/useAnnounce` 的 临时待办）。 | B | G12 modal live region 路由 |
| TP-042 | DateInput.md:11 | 1. **`nativeDateSegments` 引擎探测简化为指针近似（临时待办）**：官方用 CSS 伪元素实测区分「picker-only（iOS/… | B | G1 测量/触摸内核（引擎探测） |
| TP-066 | FormLayout.md:12 | 1. **layer-scoped context**（临时待办 Layer）：官方 `createLayerScopedContext | B | G12 createLayerScopedContext |
| TP-070 | InputGroup.md:18 | 2. **layer-scoped context**（临时待办 Layer）：官方 `createLayerScopedContext | B | G12 createLayerScopedContext |
| TP-075 | Layout.md:24 | 3. context layer-scoped 语义：临时待办 Layer（普通 InjectionKey；AppShell 根重置）。 | B | G12 createLayerScopedContext |
| TP-076 | Layout.md:27 | 5. `LayoutPanel.resizable`：临时待办 Resizable（忽略该 prop）。 | B | W10-A12 Resizable 已落地，待接线 |
| TP-080 | Markdown.md:5 | - 结论：**DOM ✅（parity:dom fixtures 34/34）/ 样式 ✅（parity:css 0 ❌，⚠️ 已逐条解释）/ 行为 ✅（已覆盖子集：块/行… | B | G14 Markdown 插件子系统 |
| TP-089 | OverflowList.md:10 | 1. **临时待办 sharedResizeObserver**：官方共享 ResizeObserver + 隐藏测量容器 | B | G5 sharedResizeObserver |
| TP-090 | Overlay.md:28 | - `useOverlay` 的 `useClickableContainer` 触摸手势细节（临时待办）。 | B | G1 触摸手势细节 |
| TP-105 | SideNav.md:21 | 5. **临时待办 Resizable**：`resizable` prop 被忽略。 | B | W10-A12 Resizable 已落地，待接线 |
| TP-118 | TableHeaderCell.md:13 | - 临时待办：截断表头的键盘焦点 tooltip（官方 `useCutTextOnKeyboardFocus`，依赖 Tooltip/Layer） | B | G5 截断测量 useCutTextOnKeyboardFocus |
| TP-119 | TableSelectionToolbar.md:19 | - 临时待办：无 roving tabindex / 键盘提示 / SizeProvider（Button 显式传 size，DOM 等价）； | B | G11 SizeContext + G15 roving tabindex |
| TP-129 | Toast.md:13 | 1. **MediaTheme 运行时测色 / MediaDarkPage 未移植（临时待办）**：首帧决议与官方一致 | B | G16 MediaTheme auto 测色 |
| TP-132 | ToastViewport.md:13 | 1. **不集成 LayerProvider 的 toast outlet（临时待办）**：官方 `LayerProvider` 渲染 | B | G12 toast outlet |
| TP-133 | ToastViewport.md:19 | 2. **模态内视口换宿主未移植（临时待办）**：官方在 dialog 打开时把视口 host 移进 | B | G12 模态内视口换宿主 |
| TP-136 | Tokenizer.md:97 | 3. **尾部队列宽度测量 `useEndLaneReserve` 未移植（临时待办）**：官方用 `ResizeObserver` | B | G5 useEndLaneReserve 测量 |
| TP-151 | composables.md:255 | ### 4.5 仍缺项（临时待办） | B | G7 软键盘 rideKeyboard/reveal pan |

## C. 文档过期 / 等价实现（56 条；已改写或删除登记）

| ID | 原位置 | 原条目摘要 | 分类 | 处理 / 依赖 |
| --- | --- | --- | --- | --- |
| TP-001 | AlertDialog.md:61 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-002 | AppShell.md:72 | \| SideNav 移动形态（`topbar` / `drawer` / `drawer-content`） \| AppShell 已按官方形状 provide `Side… | A2 | W10-A10 SideNav 移动形态待接线 |
| TP-003 | Banner.md:67 | 临时待办，真实缺口而非归一化问题）；Button 接线后全部转绿，并额外锁定 2 条边界分支。 | C | 历史说明改写：Button tooltip 已接线 |
| TP-004 | BottomSheet.md:86 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-005 | BottomSheetSwitcher.md:44 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-010 | Calendar.md:76 | \| 键盘实现 \| `useGridFocus` 未在共享 composables 中移植，CalendarMonthGrid 内逐行移植其 Calendar 用法 \| 共享… | C | 代码复用债 G15（行为等价） |
| TP-011 | Calendar.md:95 | ## 历法系统（16 种 ECMA-402，临时待办 已清） | C | 历法纯 TS 已实现 |
| TP-012 | Carousel.md:11 | followShown 已移植；剩余差异见 临时待办 与 SnapPaging.md）** | C | 改写为指向下方清单 |
| TP-013 | Carousel.md:54 | \| i18n 英文回退内联在 `Carousel.i18n.ts` \| i18n Provider 子系统未移植（临时待办） \| 文案与官方英文目录逐字一致… | A2 | W10-A02 Carousel i18n shim 替换 |
| TP-014 | Carousel.md:58 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-015 | Chat.md:18 | 0 ❌、0 多余属性）/ 行为 ⚠️（触发菜单 UI 与键盘 ride 等登记为 临时待办，见下； | C | 行为清单改写 |
| TP-019 | CheckboxInput.md:6 | （指示器已接入 `components/Indicator`；临时待办 依赖见下） | C | 实现说明改写 |
| TP-020 | CheckboxInput.md:66 | \| 触摸按压/命中带 \| **临时待办 press 控制器 / useTouchHitArea** \| 只输出官方 SSR 的 `data-astryx-p… | B | G1 useTouchHitArea 命中测量 |
| TP-021 | CheckboxInput.md:67 | \| `disabledMessage` 的 Tooltip \| **临时待办 Tooltip / Layer** \| 官方 hover/focus 显示原因… | A | disabledMessage Tooltip 已接线 <br>`CheckboxInput.vue` |
| TP-022 | CheckboxList.md:6 | - 结论：**DOM ✅ / 样式 ✅（0 ❌）/ 行为 ✅**（Field 已复用；行已改为组合 `Item`，列表容器仍依赖 临时待办 List，见下） | C | 结论改写：List 已移植 |
| TP-023 | CheckboxList.md:54 | \| `List`（列表容器） \| **临时待办 List** \| 官方用 `List`（`ul.astryx-list` + 密度/分隔线/edge）组织行… | C | 内联等价标记（List 已移植） |
| TP-024 | CheckboxList.md:55 | \| 禁用原因的 Tooltip \| **临时待办 Tooltip/Layer** \| 与 CheckboxInput 同：仅 aria 连线；fixture… | A | 经 CheckboxInput 接入 Tooltip |
| TP-025 | CheckboxListItem.md:19 | 临时待办），本组件直接组合 **`Item`**（`as="li" class="astryx-list-item"`），不再 | C | ListItem 说明改写 |
| TP-026 | CheckboxListItem.md:105 | \| 禁用行吞掉委托的合成点击 \| **临时待办 Item** \| 官方 `useClickableContainerProxy` 有 `disabled` … | C | Item disabled 早退已移植 <br>`Item.vue` |
| TP-027 | CheckboxListItem.md:106 | \| 禁用原因的 Tooltip \| **临时待办 Tooltip/Layer** \| 与官方同：组 `disabledMessage` 的 tooltip … | A | 经 CheckboxInput 接入 Tooltip |
| TP-028 | ClickableCard.md:58 | `disabledInteractionProps`、`safeUrl` 导航规则）。临时待办，待共享 composables 合并。 | C | G15 共享 useClickableContainer 已落地 |
| TP-030 | CodeBlock.md:119 | \| `applyHighlightRangesChunked` / `applyHighlightRangesBatch` / `applyHighlightRangesF… | B | G26 CSS Highlight API range 高亮 |
| TP-031 | CodeBlock.md:164 | SSR/无 API 的 span 形态（见 临时待办）。 | C | 改指向 G26 |
| TP-032 | CodeBlock.md:196 | ## 未覆盖 / 临时待办 | C | 章节标题清理 |
| TP-033 | Collapsible.md:7 | - 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（`animatedLayout` 布局动画为 临时待办）** | C | 结论改写 |
| TP-034 | Collapsible.md:52 | \| `animatedLayout`（布局高度动画手柄）只接受、不驱动 \| `motion/animatedLayout` + `LayoutChangeSnapshot`… | A2 | W10-A06 motion 已落地，animatedLayout 待接线 |
| TP-035 | Collapsible.md:58 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-041 | ContextMenu.md:44 | \| 1 \| **bottom-sheet / adaptive 未移植**，一律光标定位 popover \| `MenuBottomSheet*`/`useAdaptive… | A2 | W10-A03 adaptive/bottom-sheet 接线 |
| TP-043 | DateInput.md:24 | 8. **非 Gregorian 历法（临时待办 已清）**：`calendar` 支持官方全部 16 种 ECMA-402 历法 | C | 历法已实现 |
| TP-045 | DateRangeInput.md:16 | \| Popover 用 `Layer` 组合代替官方 `usePopover` \| 官方 `usePopover` 未作为公开 API 移植（临时待办） \|… | C | G15 公开 API 归属（Popover/Layer 等价实现可用） |
| TP-046 | DateRangeInput.md:17 | \| 非 Gregorian 对齐日历（persian/hebrew/…） \| ✅ 已实现（临时待办 已清）：显示格式化走 `i18n/calendarSys… | C | 历法已实现 |
| TP-047 | DateTimeInput.md:34 | ## 已登记偏差 / 临时待办 | C | 章节标题清理 |
| TP-048 | DateTimeInput.md:42 | \| 非 Gregorian 历法（已实现，临时待办 已清） \| 官方依赖 Temporal；本仓库用 `i18n/calendarMath.ts` 纯 TS… | C | 历法已实现 |
| TP-049 | DateTimeInput.md:45 | \| 软键盘（临时待办） \| 共享键盘抽象已移植（`composables/keyboardHeight` / `useMobileKeyboard`，见 `… | A2 | W10-A04 软键盘接线 |
| TP-052 | Dialog.md:41 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-054 | Drawer.md:49 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-056 | DropdownMenu.md:95 | \| 1 \| **bottom-sheet / adaptive 呈现未移植**：`presentation="bottom-sheet"`、`"adaptive"` 一律退… | A2 | W10-A03 adaptive/bottom-sheet 接线 |
| TP-057 | DropdownMenu.md:96 | \| 2 \| **触摸按压模型简化**：保留行内 `data-astryx-press` 反馈与「鼠标按下即打开」，手指长按打开走 click；`useMenuPress` … | B | G1 useMenuPress 菜单手势 hook |
| TP-058 | EmptyState.md:91 | 本组件的 `blockText`/播报逻辑应迁移过去（临时待办，登记于此）。 | C | G15 共享 useBusyAnnouncement 已落地 |
| TP-060 | FieldStatus.md:12 | - 已登记偏差 / 临时待办： | C | 章节标题清理 |
| TP-062 | FileInput.md:92 | \| `statusVariant='tooltip'` 的浮层（可聚焦状态按钮 + tooltip 层）未实现（临时待办 Tooltip/Layer） \| … | A2 | W10-A01 Tooltip 变体接线（statusVariant） |
| TP-063 | FileInput.md:95 | \| `accept`/`maxSize`/`maxFiles` 校验文案：官方 i18n catalog → 内联英文目录（临时待办 i18n） \| Int… | A2 | W10-A02 i18n shim 替换 |
| TP-067 | Heading.md:65 | ## 临时待办 | C | 章节标题清理 |
| TP-068 | HoverCard.md:25 | \| 4 \| `useHoverCard` \| 未导出（临时待办） \| 自定义表面场景暂时只能复用组件或 Tooltip 的 useTooltip \| | C | G15 公开 API（组件已移植，hook 未进 barrel） |
| TP-069 | IconButton.md:26 | - 继承 Button 的全部已登记偏差 / 临时待办（截断标签 tooltip、Icon 默认尺寸、 | C | 已接通：Button tooltip/尺寸 G11 |
| TP-071 | InternationalizationProvider.md:93 | \| 5 \| `calendarSystem`：16 历法全量实现，机制改为纯 TS（临时待办 已清） \| ✅ 已对齐（机制偏差） \| 官方 `utils/c… | C | 历法已实现 |
| TP-072 | InternationalizationProvider.md:96 | \| 8 \| 各组件硬编码英文尚未接线 \| **临时待办** \| 见 §7「建议替换点」。基础设施已就绪（`useComponentTranslator` +… | A2 | W10-A02 i18n 接线（各组件 shim） |
| TP-073 | InternationalizationProvider.md:344 | \| 剩余 临时待办 英文 shim \| `FileInput` / `PowerSearch` / `Selector` / `CommandPalette… | A2 | W10-A02 i18n 接线（各组件 shim） |
| TP-074 | Kbd.md:49 | ## 已登记偏差 / 临时待办 | C | 章节标题清理 |
| TP-077 | Lightbox.md:83 | \| 画廊切换 polite 播报（官方 modal 内 live region） \| `useAnnounce` 页面级 region（临时待办：未路由进 … | B | G12 modal live region 路由 |
| TP-078 | Lightbox.md:140 | ## 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-079 | Link.md:110 | ## 临时待办（等待依赖组件/共享层移植后替换） | C | 章节标题清理 |
| TP-081 | Markdown.md:46 | \| Copy 按钮 tooltip \| `IconButton tooltip` → Tooltip/Layer（可见提示 + 惰性 `<template>` 哨兵） \| … | A2 | W10-A01 Tooltip 接线（Copy 按钮） |
| TP-082 | MetadataList.md:62 | \| 折叠按钮文案 `Show more` / `Show less` 内联官方英文目录 \| i18n 子系统（InternationalizationProvider）尚未… | A | MetadataList i18n 已接线 <br>`MetadataList.vue` |
| TP-083 | MobileNav.md:44 | \| 退场动画 \| 关闭即 `dialog.close()`（官方按 `--duration-medium` 延迟 + `presentationHold` 保留渲染） \| … | A2 | W10-A06 motion 已落地，退场动画待接线 |
| TP-084 | MobileNav.md:46 | \| `ModalAnnounceProvider` / `LayerDepthProvider` / `LayerContentBoundary` \| 未移植 \| 依赖 L… | B | G12 Layer 作用域/modal outlet |
| TP-085 | MobileNav.md:47 | \| `MobileNavToggle` 默认图标尺寸 \| 显式 `size="sm"`（官方 `<Icon icon="menu" color="inherit" />` … | B | G11 SizeContext/IconDefaultSizeProvider |
| TP-086 | MoreMenu.md:26 | \| 1 \| **tooltip 惰性 marker**：官方 Button 的 tooltip 在 SSR 输出一个 `<template>`（关闭态）并在打开时移除；Vu… | A | MoreMenu tooltip marker 已对齐（DropdownMenu 透传） <br>`MoreMenu.vue/DropdownMenu.vue` |
| TP-094 | Popover.md:29 | \| 6 \| `usePopover` \| 未公开导出（临时待办） \| 自定义表面场景暂时复用组件 \| | C | G15 公开 API（组件已移植） |
| TP-095 | PowerSearch.md:10 | content-search / 分组字段 / 1000 行浏览上限 / 二次确认；未移植细节见 临时待办）** | C | 改写为指向 GAP 清单 |
| TP-096 | PowerSearch.md:120 | 可删除该分支（代码内已标 临时待办）。 | C | 代码注释标记改写 |
| TP-097 | PowerSearch.md:151 | ## 临时待办（未覆盖 / 后续） | C | 章节标题清理 |
| TP-100 | ScrollableArea.md:73 | Table 的滚动区域与窗口化复用同一实现（原先两处本地 临时待办 副本已删除）： | C | 历史说明（已收口） |
| TP-101 | SegmentedControl.md:10 | - `useListFocus` 在组件目录内移植（临时待办 迁移 composables）。 | C | G15 代码复用债 |
| TP-102 | SelectableCard.md:56 | 2. **`useClickableContainer` 组件内副本**（`selectableContainer.ts`）：临时待办； | C | G15 代码复用债 |
| TP-103 | Selector.md:63 | 已注明 临时待办）。Item 落地后已改为**直接组合 `../Item`**： | C | 历史说明改写 |
| TP-106 | SideNavHeading.md:22 | \| 菜单浮层细节 \| 安全三角 hover / press 跟踪 / `useMenuOverflow` / `NavHeadingMenu` 宿主上下文（`NavHead… | B | G1 菜单 hover/press/overflow 体系 |
| TP-107 | Slider.md:73 | \| 1 \| 触控/笔手势（`sliderTouchController.ts` 1286 行）\| UISlider 手势子系统未移植；Vue 版做最小等价实现（thumb … | A2 | W10-A11 手势宿主接线（sliderTouchController） |
| TP-108 | Slider.md:74 | \| 2 \| 值 tooltip 状态机 \| 官方 `useTooltip`（1062 行）的 delay/hold/外部关闭/焦点门控未逐条移植；Vue 版用 hover … | A2 | W10-A01 Tooltip 状态机接线 |
| TP-109 | SnapPaging.md:88 | ## 已登记偏差（临时待办） | C | 章节标题清理 |
| TP-110 | Step.md:100 | \| i18n 文案本地英文兜底（临时待办） \| `InternationalizationProvider` 未落地 \| 英文逐字符一致；locale 覆盖… | A | Step i18n 已接线 <br>`Step.vue` |
| TP-111 | Stepper.md:114 | \| i18n 文案为本地英文兜底（`translations.ts`，临时待办） \| 本波次 `InternationalizationProvider` … | A | Stepper i18n 已接线 <br>`Stepper.vue` |
| TP-112 | Switch.md:95 | \| `disabledMessage` 的 Tooltip \| **临时待办 Tooltip/Layer** \| 只做 VisuallyHidden + `… | A | Switch disabledMessage Tooltip 已接线 <br>`Switch.vue` |
| TP-113 | Switch.md:97 | \| `useTouchHitArea` 命中带测量 \| **临时待办** \| input 的 `calc(100% + insets)` 规则已按官方声明就… | B | G1 useTouchHitArea 命中测量 |
| TP-114 | TabList.md:11 | - `useListFocus` 目录内副本（临时待办）；`focusin/focusout` 替代 React 冒泡 onFocus/onBlur。 | C | G15 代码复用债 |
| TP-115 | Table.md:104 | ## 4. 已登记偏差（非 临时待办） | C | 标题清理（原文本已注明非缺口） |
| TP-116 | Table.md:116 | ## 5. 未覆盖 / 后续（临时待办） | C | 章节标题清理 |
| TP-120 | Text.md:11 | - **结论：DOM ✅ / 样式 ✅ / 行为 ✅（截断 tooltip 表面为 临时待办，见下）** | C | 结论改写（截断 tooltip 已接） |
| TP-121 | Text.md:81 | ## 临时待办（等待依赖组件移植后替换） | C | 章节标题清理 |
| TP-131 | Toast.md:66 | > 临时待办，与 L5 首帧判定无关。 | C | 历史说明改写 |
| TP-134 | ToggleButton.md:32 | - Tooltip（Button 透传，临时待办，见 Button.md）； | C | 已接通（tooltip 透传 Button） |
| TP-135 | Tokenizer.md:62 | （见 临时待办）。本实现按官方源码复刻，未额外添加 `role="list"`，以免改变官方 DOM 契约。 | C | A11y 说明改写 |
| TP-137 | Toolbar.md:10 | - `useListFocus` 目录内副本（临时待办）；ref 暴露内层 toolbar div（官方 ref 指向 Section 根）。 | C | G15 代码复用债 |
| TP-138 | Tooltip.md:58 | \| 6 \| Lab 懒挂载 \| `TooltipPresentInterestContext` 未移植 \| Text/Link 的 临时待办 Tooltip… | C | G15 性能项（懒加载），Text 已接线 |
| TP-139 | TopNav.md:37 | \| `useMenuHover` 安全三角 hover / `useMenuPress` 滑动选中 / `useMenuOverflow` / `useListFocus`… | B | G1 useMenuHover 安全三角/菜单 hook |
| TP-140 | TopNav.md:38 | \| `popoverOverlap` / mega `panelAnimation` 叠压与动画 \| 临时待办 \| 定位由 `Layer` CSS anch… | A2 | W10-A06 motion 已落地，panelAnimation 待接线 |
| TP-141 | TopNavHeading.md:17 | \| 菜单浮层 \| 安全三角 hover / `useMenuPress` 滑动选中 / `useMenuOverflow` / `useListFocus` roving … | B | G1 菜单 hover/press/overflow 体系 |
| TP-142 | TopNavHeading.md:18 | \| 浮层定位 \| `popover` / `popoverOverlap` 的 `anchor-size(width)` 宽度与叠压位移未实现 \| Layer 的 CSS … | A2 | W10-A06 motion 已落地，浮层叠压待接线 |
| TP-143 | TopNavItem.md:20 | \| 抽屉模式 \| 由 `TopNavRenderContext === 'drawer'` 决定；当前 AppShell 未 provide \| AppShell 接线 T… | A2 | W10-A10 TopNav drawer 模式待接线 |
| TP-144 | TopNavMegaMenu.md:18 | \| 面板动画 / 视口收敛 \| `panelAnimation`（`:popover-open` 过渡 + `@starting-style`）与 `panelViewpo… | A2 | W10-A06 motion 已落地，panelAnimation 待接线 |
| TP-145 | TopNavMegaMenu.md:19 | \| 交互 \| 安全三角 hover、`useMenuOverflow`、`popoverTarget` invoker 的 light-dismiss 豁免、面板内 typ… | B | G1 菜单手势/交互体系 |
| TP-146 | TopNavMegaMenuItem.md:19 | \| 抽屉模式 \| 依赖 `TopNavRenderContext==='drawer'`（AppShell 未接线） \| 临时待办 AppShell \| 独… | A2 | W10-A10 TopNav drawer 模式待接线 |
| TP-147 | TopNavMenu.md:19 | \| hover 交互 \| 官方 `useMenuHover` 的安全三角路径、关闭后鼠标位置抑制、popoverTarget invoker 语义未移植 \| 依赖 inpu… | B | G1 菜单 hover/press 体系 |
| TP-148 | TopNavMenu.md:20 | \| 指针按压 \| `useMenuPress` 滑动选中、`pressOnItemsOnly`、`useMenuOverflow` 触摸滚动决策未移植 \| 同上 \| 触摸滑… | B | G1 菜单手势/交互体系 |
| TP-150 | TreeList.md:40 | ## 临时待办 / 未覆盖 | C | 章节标题清理 |
| TP-152 | composables.md:268 | ## Wave 9 batch B 新增（临时待办 清扫） | C | 章节标题清理 |

## 仍存依赖项清单（汇总，2026-11-25 清扫后）

实时剩余 77 行临时登记全部指向下列编号（一个编号可对应多行）：

| 依赖 | 类型 | 说明 | docs/09 |
| --- | --- | --- | --- |
| W10-A01 | A 待接线 | Tooltip/HoverCard 残余接线（FileInput/TextInput tooltip 变体、Markdown Copy、Timestamp hover 卡、TableHeaderCell、Slider、Link） | §6 |
| W10-A02 | A 待接线 | i18n shim 替换（10 个组件） | §6 |
| W10-A03 | A 待接线 | adaptive/bottom-sheet 菜单表面接线 | §6 |
| W10-A04 | A 待接线 | 软键盘 lift/reveal 接线 | §6 |
| W10-A05 | A 待接线 | 共享测量接线（scroll owner 等） | §6 |
| W10-A06 | A 待接线 | motion 运行时接线（Collapsible/TreeList/TopNav/MobileNav/Outline/FieldStatus 等） | §6 |
| W10-A07 | A 待接线 | 共享 hooks 抽取/切换（useListFocus/useGridFocus/useClickableContainer 副本等） | §6 |
| W10-A08 | A 待接线 | Pagination input 变体 / pageSizeOptions | §6 |
| W10-A09 | A 待接线 | Table contextMenuActions 注入、PowerSearch NestedEditor | §6 |
| W10-A10 | A 待接线 | SideNav/TopNav 移动形态 | §6 |
| W10-A11 | A 待接线 | 手势宿主接线（Toast pan / Slider controller / Item Swipe / Lightbox pager） | §6 |
| W10-A12 | A 待接线 | Resizable 接线（SideNav/Layout/AppShell） | §6 |
| G1 | B 缺失 | 菜单手势 hooks + 命中测量（手势内核已落地） | §1 |
| G5 | B 缺失 | sharedResizeObserver / 共享测量残余 | §1 |
| G7 | B/A | 软键盘 rideKeyboard / reveal pan 残余 | §1 |
| G8 | B 缺失 | 语音/口述子系统 | §1 |
| G10/W10-A12 | A 待接线 | Resizable 子系统已落地，SideNav/Layout/AppShell 待接线 | §1/§6 |
| G11 | B 缺失 | SizeContext / SizeProvider | §1 |
| G12 | B 缺失 | Layer 作用域 / modal outlet / 模态内播报 | §1 |
| G14 | B 缺失 | Markdown 插件 | §1 |
| G16 | B 缺失 | MediaTheme auto 测色 | §1 |
| G23 | B 缺失 | 复杂容器边缘能力（Table context 聚合、Chat trigger menu 等） | §1 |
| G26 | B 缺失 | CSS Highlight API range 高亮 | §1 |

> 维护：新增 `临时待办` 必须带 `G#`/`W10-A##`；收口后同步本文件、docs/09 与组件 parity 文档。
