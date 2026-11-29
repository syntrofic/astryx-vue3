# MultiSelector 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/MultiSelector/`
  （`MultiSelector.tsx` 2897 行、`hooks.ts` 395、`types.ts`）+ `MultiSelector.doc.mjs`
- Vue 实现：`packages/core/src/components/MultiSelector/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（核心多选语义）**
- 覆盖：fixtures 24 条
  - triggerDisplay：count / labels / badges（含 maxBadges 折叠 +N）（3/3）
  - variant：input / secondary / ghost（3/3）；size：sm / md / lg（3/3）
  - 空值（placeholder）/ 多选（1、2、6 项）/ 对象选项（含 disabled）/ section+divider
  - disabled / readOnly / loading / status（input attached + secondary detached）/
    description+required / hasSearch / htmlName（多隐藏 input，禁用不提交）/
    hasSelectAll / isDefaultOpen（SSR 关闭）/ width
- 自动化结果：
  - `parity:dom -- MultiSelector`：**fixtures ✅ 24 / ❌ 0 · 组件 1/1**
  - `parity:css -- MultiSelector`：**keys 43 · ✅ 43 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/MultiSelector`：**20/20 ✅**
- 键盘 / aria 对照结论：
  - trigger：`ArrowUp/Down` 打开并落点启用项；打开后循环移动；`Home/End/PageUp/PageDown`；
    `Enter/Space` 切换高亮项（保持面板打开）；`Escape` 关闭；`Tab` 关闭；
    `Delete/Backspace` 关闭态 + `hasClear` 时清空全部。
  - 搜索态：combobox 语义移到搜索输入框（`role=combobox` + `aria-autocomplete=list` +
    `aria-controls` + `aria-activedescendant`），方向键/Enter/Escape 由搜索框处理。
  - aria：trigger combobox + `aria-haspopup=listbox` + `aria-expanded` + `aria-controls`；
    readOnly 去掉 popup 属性并加 `aria-readonly`；disabled 保留 `tabindex=0` +
    `aria-disabled`；listbox `aria-multiselectable="true"`，option `aria-selected`。
  - 与 Selector 的一处**官方差异**已照抄：MultiSelector **没有** `isValueInTriggerName`
    （搜索态不把值并入 trigger 可访问名；labelID 仅在调用方传 aria-labelledby 时给 Field）。
- 已登记偏差：
  1. **InputGroup 分支**：组内直接返回控件，使用组样式、禁用状态和可访问名称。
     `controlXstyle`、`controlClassName` 和 `controlStyle` 应用到控件盒。组内局部说明通过
     隐藏文本提供可引用的 ID。组内布局、焦点和读屏待验收。
  2. **option action 网格**（AST-058）：提供 option/action 双单元格。实例首次出现操作后
     保持 grid 语义，过滤或异步替换选项时维持相同的角色。完整键盘模型待验收。
  3. **hasCreate**：提供 `Create "<query>"` 行，通过 `change.type='create'` 区分创建。
  4. **乐观状态**：`changeAction` 更新当前展示与忙碌状态。隐藏表单字段使用调用方的已提交值。
  5. **Tooltip**：清除按钮复用 Field 的 InputClearButton。默认触发器支持状态和禁用提示，
     自定义触发器使用调用方的无障碍描述。
  6. **indicator**（`useIndicator('check')`）与菜单按压/溢出测量未移植；勾选框为等价实现
     （`aria-hidden` 装饰 + `data-state`），视觉与官方 CheckboxInput 有差异。
  7. **BottomSheet / adaptive 呈现**已接线。弹层选中项覆盖测量待对齐。
  8. **i18n**：固定官方 en fallback 文案。
- 未覆盖/后续：
  - `renderTrigger` 自绘控件模式的 L2（函数不可 JSON 序列化，单测覆盖）；
  - `hasCreate`、异步网格状态及组内焦点的浏览器行为；
  - `useMultiCombobox` 的完整键盘模型（网格 cell 导航、快照排序、announce 文案）。

## 2026-11-27 签名审计修正（api-parity callSignatures）

官方对照：`dist/MultiSelector/MultiSelector.d.ts`、`dist/MultiSelector/hooks.d.ts`。本轮把
`MultiSelector`（SFC props）从 `unresolved` 推进到 **vueAdaptations**、`useMultiCombobox` 从
`unresolved` 推进到 **differences**（已定位、可行动），修复如下：

1. **`MultiSelectorRenderTriggerProps.onClick`**：原为手卷可选参
   `(event?: {preventDefault?, stopPropagation?}) => void`，改为官方语义的原生事件
   `(event: MouseEvent) => void`（审计的 vueTypeEquivalent 只认原生事件类型）；`aria-disabled`
   改为可选（官方经 `Omit<FieldInputBaseProps,…>` 继承而来，本身可选）。运行时
   `handleTriggerClick` 签名同步收紧，行为不变。
2. **`useMultiCombobox` 显式返回类型**：补写 `UseMultiComboboxResult` 接口并标注在函数上
   （官方本来就有显式接口；此前依赖推断导致审计解析器无法抽取形状 → unresolved 的解析器
   层面原因）。成员与官方逐项对应，静态值以 `Ref`/`ComputedRef` 承载（return 位置的注册
   Vue 适配）。
3. **`onToggle` 元数修正（真实 API 偏差）**：本地原为 `(itemValue, index) => void`，官方为
   `(itemValue: string) => void`。移植官方哨兵值机制：`SELECT_ALL_VALUE = '__xds_select_all__'`、
   `CREATE_VALUE_PREFIX = '__astryx_multi_selector_create__'`，select-all/create 行改用哨兵 value，
   点击与键盘统一经 `handleNavigableToggle(itemValue)` 按值分发（官方 `handleNavigableToggle`
   同形）；渲染处的对象身份比较改为 value 比较。`onToggle` 类型与运行调用均已对齐。
4. **typeahead 标签（真实行为偏差）**：`getItemLabels` 原为 `item.label ?? item.value`，
   官方只传 `item.label`（无 label 的选项不参与输入即跳）。已对齐。
5. **`listboxRef` 选项移除**：官方 `useHighlightedOptionScroll` 用 `document.getElementById`
   全局查找，本地曾加 `listboxRef` 参数。移除后统一走 document 回退，公共 API 与官方一致
   （官方在同源 iframe 场景同样不跨文档，行为无回归）。
6. **`keyboardHighlight` 移出 hook**：官方该状态不在 `useMultiCombobox` 返回里，而是组件侧
   `useKeyboardHighlight` 按共享交互模态（keyboard/pointer）包装 keydown/hover 得到。本地
   改为在 `MultiSelector.vue` 内维护同名简化布尔（keydown 置 true、mouseenter/trigger 点击/
   关闭置 false），hook 公共面与官方一致。**登记偏差**：模态级语义未移植（如滚动引发的
   mouseenter 在官方不清除键盘高亮），与姊妹移植 `SelectorControl` 的简化一致。

剩余已定位 differences（诚实记录、非 unresolved）：`selectableItems` 等输入参数的
`MaybeRefOrGetter` 包装属注册 Vue 适配；嵌套 `MultiSelectorOptionData` 的 `icon`/`action`/
`description` 联合成员形状与官方 ReactNode 联合不完全同形（本地 `VNodeChild` 已涵盖字符串，
额外列出的图标名字面量收窄了联合形状）——属类型联合宽度的定位差异，运行时无影响。

## 打开高亮跟随同步显示（theme census 对齐）

官方 `useSelectorPresentation.show()` 返回 popover 是否**在这次调用里**显示
（`onShow` 置 `didShowPopoverRef`）：光关闭层在按压释放处理期间（`isReleaseInFlight()`）
被要求显示时，`useLayer.openNow` 把显示推迟到 `afterRelease`，`show()` 返回 `false`，
`useMultiCombobox` 的 `onOpen() !== false` 检查随之跳过打开高亮；已打开时也返回 `false`；
底部抽屉立即显示返回 `true`。Vue `MultiSelector.showSurface()` 按同一语义返回
`usesSheet || !isReleaseInFlight()`（打开态返回 `false`），层本身仍由 `useLayer` 的
释放期推迟显示。回归：`MultiSelector.test.ts`「the opening highlight follows a synchronous show」
（普通点击高亮首项；释放期内页面派发的 click（detail 0）打开后无高亮）。

theme census 的 openLayers 遍历同时按固定版事件模型执行（linkedom 无捕获阶段：
捕获监听器按冒泡顺序最后触发；一次按压的事件之间不跑宏任务），oracle 中
selector-option-row / multi-selector-option 的「无打开高亮」记录因此一致，
原 census-environment 白名单条目已删除。

## 浮层双层结构迁移（2026 浮层所有权对齐，oracle 0b48882）

官方 `usePopover` 的渲染结构是「外层定位 Layer（`layer.render` 创建，拥有定位几何
与 render 级 xstyle/style）+ 内层 `astryx-popover` 表面（usePopover 无条件创建，
拥有稳定契约类、表面视觉、role/aria、hook 级 xstyle）」。本次迁移把 Vue 版从
「Layer 根节点身兼两职」迁回官方双层结构：

- 新增 `Popover/PopoverSurfaceBox.vue` 共享内层表面原语（`astryx-popover` +
  `astryx-<surfaceTarget>` 稳定类、position:relative、背景/圆角/shadow-low、
  可选 padding、role/aria-modal/aria-label/tabIndex 按 role 配置、隐藏兜底关闭按钮）。
- 外层 Layer 不再携带 `astryx-popover`/`astryx-<target>` 类，新增
  `hasEntranceAnimation`（默认 true 不影响 Tooltip/HoverCard 等范围外消费方）；
  迁移消费方传 false 后由 `astryx-layer__no-entrance` 抑制内置入场动画——官方
  useLayer 从不给层容器加动画（`layerAnimations` 注释：anchored layer 自身动画
  在 Chromium 每帧重排）。
- 打开态 DOM 回归测试：`Popover/popoverSurfaceOwnership.test.ts` 断言稳定类/
  内容/role/动画/min-width 的所有权落点（SSR 关闭态只剩哨兵，覆盖不到打开态）。

MultiSelector 迁移要点：
- 内层表面 `surfaceTarget: 'multi-selector-popup'`、`role: 'none'`、无关闭按钮；
  官方不传 hook xstyle——表面无入场动画（与官方一致）。
- 外层 Layer 保留 min-width clamp 级联（`astryx-multi-selector__popup`）。
## clear 焦点归还加强（2026-11-28，parity-plus，非 exact port）

官方 `MultiSelector.tsx:1729` 只在 `e.detail === 0`（键盘激活）时把焦点交还
trigger：键盘激活后焦点留在随清除卸载的 clear 按钮上，不移交会跌回 `<body>`；
指针按压靠 pointerdown/mousedown preventDefault 从不移焦，故搜索输入内的焦点不动。

但官方 `hasClear` 的文档契约是 "resets the value to an empty array **and returns
focus to the trigger**"。除键盘路径外还有两种焦点无处安放的形态官方在 React 下
同样搁浅：清除前焦点就在 `<body>`，或焦点落在 clear 按钮自身（如触摸命中——
触摸按压不产生 preventDefault 覆盖的鼠标移焦语义时，焦点可能确实落在按钮上）。
Vue 版 `handleClear` 按契约统一修复三种搁浅形态（`!event || detail === 0 ||
active 为 null/body/clear 按钮`），且绝不把焦点从开场面板的搜索输入里拽出
（官方注释明确禁止，本条严格保留）。**这是有意为之的 parity-plus 加强：
行为在任何引擎都不劣于官方，且符合官方自己声明的契约；exact port 应仅含
`detail === 0` 分支。**

## 网格子系统（AST-058）验收与收尾（2026-11-28，本轮）

本轮对「option action 网格」做了逐行对照验收（官方 `MultiSelector.tsx` + `hooks.ts`
vs Vue 端口），结论：**网格子系统此前已基本移植完成，登记的两条 n/a 均已失效**。
`parity-css.config.json` 已删除（无剩余诚实 n/a 条目）。

逐项对照证据（官方 → Vue）：
- grid 闩锁：`useState(hasActions)` + 一旦出现 action 不可逆 → `isGrid` ref + `watch(flush:'sync')` 同语义。
- 行结构：`role=row` + 两个 `role=gridcell`（option cell id `<itemId>-option`、action cell
  id `<itemId>-action` + `data-multi-selector-action-cell`）逐字一致；grid 模式行无 onClick/
  onMouseEnter，option cell 承担 toggle 与 hover（FR4）。
- 键盘模型（`useMultiCombobox` 逐行比对）：inline-end/start 方向键在格子间移动且 RTL 镜像
  （`isRtlElement`）；行切换一律落回 option cell（`setHighlightedIndex` 复位 highlightedCell）；
  action cell 上 Enter 只触发 `onActivateAction`（点击 cell 内第一个可聚焦控件），不改选中；
  `aria-activedescendant` 在 action cell 高亮时指向 action cell id；行无 action 时 inline-end
  不移动但按键仍被吞（与官方一致：高亮行上左右键不再是搜索框光标键）。
- 搜索框转发：`isGrid && highlightedIndex >= 0` 时 ArrowLeft/Right 转发给 combobox（官方
  `onKeyDown` 同样条件）；hover 进 action cell 仅在 `item.action != null` 时挂监听。
- aria：行 `aria-labelledby` 指向 option cell（select-all 不定态除外）；trigger
  `aria-haspopup` 按 readOnly/sheet/grid/listbox 分支与官方一致；section 在 grid 用 `rowgroup`。

本轮实际修复：
1. **`astryx-multi-selector__grid-row` 类此前从未应用**（官方 `isGrid && styles.gridRow`）——
   CSS 规则存在但为死代码。已在 grid 模式行类表补上。注：gridRow 三条声明
   （flex/center/gap-2）是 item 基类声明的子集，视觉本无副作用，此修复属忠实性收尾。
2. **重复 CSS 定义清除**：`option-cell`/`action-cell`/`action-cell--active` 三组规则在
   `@layer astryx-base` 顶部与 AST-058 区块各定义一遍（声明完全相同），已删除顶部重复，
   规则集中存放在 AST-058 区块。
3. 过期注释「Vue 版暂未渲染 action」删除（action 早已渲染）。

验证证据：
- `parity:css MultiSelector`：**keys 43 · ✅ 43 · ⚠️ 0 · ❌ 0 · 多余属性 0**（含 optionCell/
  actionCellActive，工具确认两条 n/a 登记失效后删除配置）。
- `parity:dom MultiSelector`：fixtures ✅ 24 / ❌ 0。
- `vitest run MultiSelector`：25/25 ✅（含 grid/rowgroup/row 结构用例）。
- 剩余诚实偏差不变：`useKeyboardHighlight` 模态级语义简化（见前节登记）；「弹层选中项
  覆盖测量」在官方源码中不存在对应机制（config 旧注为推测性措辞），无需移植。

## 2026-11-28 焦点返回抑制（isTriggerFocusRingSuppressed）移植

官方链路（MultiSelector.tsx:2702-2710 + useSelectorPresentation.ts:114-119/166-167/231/281 +
hooks/useFocusReturnVisibility.ts）：指针输入下关闭面板、焦点返回 trigger 时
`isTriggerFocusRingSuppressed` 为 true——输入变体**不再合成** `inputDisabledFocusStyles.ring`，
改合成 `selectorPresentationStyles.pointerRestoredFocus`（静态 borderColor/boxShadow/outline
整对象替换，抑制 `:focus-within` 环）；键盘输入下焦点落回 trigger 解除抑制；每次打开复位。

移植（此前仅 SSR/关闭态正确，动态行为缺失）：

- `useInteractionModalityTracking` + `useFocusReturnVisibility` 接线（同 DropdownMenu 既定模式），
  modality ref 经 `watch(triggerEl)` 跟随内置/自定义 trigger。
- `hideSurface`：popover 路径在焦点实际返回前 `prepareFocusReturn()`（与官方
  `handlePopoverHide` 的 prepare→focus 次序一致）；bottom-sheet 路径无条件
  `prepareFocusReturn()`（官方 `hide()` 的 sheet 分支）。
- `showSurface`：`resetFocusReturn()`（官方 `handlePopoverShow` / sheet `show()`）。
- trigger `@focus` 与 renderTrigger props 的 `onFocus`：调用方在前，`onFocusReturnTargetFocus()`
  在后（官方 triggerSharedProps.onFocus 次序）。
- `rootClasses`：`disabledFocusRing` 增加 `!isFocusRingSuppressed` 门控；
  抑制期应用 `inputPointerRestoredFocusClass`（共享 Field 家族类，级联镜像见 parity/Field.md
  同日条目）。
- ghost/secondary 悬停阴影：`triggerGhost`/`triggerSecondary` 的逐状态 `none` boxShadow
  整对象替换 base，补 `.astryx-multi-selector--ghost|--secondary.astryx-field-input__box`
  复合选择器覆写（契约 §3.15），census 消除 oracle 没有的 2 行悬停阴影。

测试：新增 6 例（SSR 禁用态 ring 存在且无抑制类 / 指针关闭合成抑制类·键盘关闭不 /
抑制期禁用态 ring 类缺席 / 未抑制禁用态 ring 保留 / 键盘 focus 解除抑制 / 重开复位），
MultiSelector 35/35、Field+MultiSelector 96/96 ✅。census 门禁 2/2，multi-selector 部件
状态行与 oracle **0 差异**。
