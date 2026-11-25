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
