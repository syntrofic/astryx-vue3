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
