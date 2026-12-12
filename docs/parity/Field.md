# Field 一致性报告

**0.7.23 复核**　输入框默认边框、悬停阴影及焦点恢复改用 `--color-border-control`。单行高度按尺寸令牌与放大字号共同计算，数字步进列还为两个图标和分隔线保留空间。共享样式的行高和边框有独立回归用例。

- 官方来源：`packages/core/src/Field/Field.tsx`（364 行）+ `FieldLabel.tsx`（397 行）+
  `fieldParts.ts`（174 行）+ `textEntryTraits.ts`（116 行）+ `fieldStatusPlacement.ts`（18 行）+
  `types.ts`（40 行）+ `inputStyles.stylex.ts`（373 行）+ `inputDisabledFocus.ts`（104 行）+
  `InputClearButton.tsx`（222 行）+ `PanelSearchInput.tsx`（312 行）+ `Field.doc.mjs`
- Vue 实现：`packages/core/src/components/Field/`
- 结论：DOM ✅（Field 24 fixtures + FieldLabel 15 + InputClearButton 3）/ 样式 ✅（keys 57 ·
  ✅ 56 · ⚠️ 1 已批准 ADR-4 模式）/ 行为 ✅（Field 21 + FieldLabel 16 + InputClearButton 8 用例；
  InputClearButton 的触摸命中带已接线，见偏差 1）
- 覆盖：fixtures 24 条，覆盖默认 / description（显式 id + 派生 id）/ required / optional /
  optional+required 并存 / disabled / labelHidden / labelHidden+description / labelIcon /
  group label / status attached（error、warning）/ status detached（error、success）/
  status tooltip / 显式 messageID / 无 message 的 status / width(number、%、rem) /
  required+description+status 组合 / labelTooltip×2（真实 InfoTip）。
- 已登记偏差：
  1. **`InputClearButton` 已移植（本条已清）**：新增 `Field/InputClearButton.vue` /
     `InputClearButton.types.ts` / `InputClearButton.fixtures.ts` / `InputClearButton.test.ts`，
     从 `Field/index.ts` 导出（与官方导出集合一致）。实现：Button ghost/sm/icon-only +
     `.astryx-input-clear-button` 主题 target（`height:20px; flex-shrink:0` 声明在本组件
     SFC，inputStyles.css 的共享副本保留）+ `.astryx-input-clear-icon` 图标 target +
     `useFieldTranslator` 的 `@astryx.inputClearButton.tooltip`（英文为 “Clear”）。
     0.7.23 的 `InputClearButton` 通过 `buttonTooltipInName` 启用包含匹配。
     当可访问名称为 “Clear Search” 时，提示已经在名称中，不追加 `aria-describedby`。
     若名称为 “Reset value”，则引用隐藏的 “Clear” 文本，首次显示后引用浮层内容。
     非触摸 pointerdown 仍调用 `preventDefault`。历史记录为 parity:dom 3/3、单测 8 例。
     **触摸命中带已接线（W11-hitArea，2026-11-25）**：`Button/buttonHitArea.ts` →
     `composables/buttonHitArea.ts`（InjectionKey + `provideButtonHitArea`）；
     `InputClearButton.vue` 提供 `CLEAR_BUTTON_HIT_AREA`（`PART_REACH=2` +
     `clearButtonGrowth` 对 field 其它部件 `clampedHitInsets`），Button 经
     `useButtonHitAreaOptions()` + 根元素 `useHitAreaWatch` 消费。见
     `docs/parity/composables.md` §5。
  2. **`labelTooltip` 的 InfoTip 已接线（本条已清）**：`FieldLabel` 直接复用已落地的
     `components/InfoTip`（Tooltip + Layer），删除最小等价物 `FieldLabelInfoTip.vue`；
     `labelTooltip` 分支恢复进 parity fixtures（FieldLabel 15/15、Field 24/24）。
     隐藏 label 时用内部类 `astryx-field-label__info-tip--hidden` 承接官方 `styles.infoTipHidden`
     （`:focus-visible` 回到文档流）。
  3. **`PanelSearchInput`** 是 Selector 与 MultiSelector 的共享搜索行。它从输入框所属文档读取交互方式，
     用共享 `InputClearButton` 清空查询，并在点击内同步把焦点送回输入框。外层接收主题类和样式，输入框接收实时 ARIA 属性。
     搜索、清除和焦点交接待浏览器验收。
  4. **`inputStyles` 导出形状**：官方 `stylex.create` 对象 → Vue 类名映射（`inputStyles.ts`），
     声明在 `inputStyles.css`；`Field.vue` 内联同一份声明以满足 parity:css 的「只读组件目录
     `.vue`」限制（单测有同步守卫）。
  5. **`useInputContainer` 子集**：官方基于 `useClickableContainer`（safeUrl / 按压反馈 /
     `data-pressable-container` 挂载后写入）；Vue 版实现嵌套交互元素判定 + focus/click 转发。
  6. **`useDevWarning` 时机**：官方每次渲染判定；Vue 版挂载后 + post-flush（composables 既定语义）。
  7. **说明和图标类型**：`Field` 按固定版接受字符串说明，`FieldLabel` 接受 `VNodeChild`。
     两者的 `labelIcon` 走相同的图标渲染入口。
  8. **无 FieldContext（澄清）**：官方没有 FieldContext；id/aria 连线全部是显式 props
     （`inputID` / `labelID` / `descriptionID` / `status.messageID`），子控件只 inject
     `FormLayoutContext` / `InputGroupContext`。Vue 版完全照此，未发明 context。
- 未覆盖：
  - `InputClearButton` 触摸命中带的真机（WebKit 邻近点击）验证（实现/单测已就位，见偏差 1）。
  - `useInputContainer` 的按压反馈/`data-pressable-container` 完整时机（共享
    `useClickableContainer` 子集，见偏差 5）。
  - `xstyle` 与 `className`/`style` 在官方 `mergeProps` 中的覆盖顺序：单测覆盖了「xstyle 合并 +
    调用方 style 覆盖」的行为，parity fixtures 禁止 `xstyle`（不可 JSON 化）。
- L3 ⚠️ 说明：`width` entry 的官方值是动态函数样式 `width`，Vue 版按 ADR-4 编译形态
  （`class` 规则 `width: var(--astryx-field-width)` + 内联变量）实现，parity:css 判为已批准模式。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/Field
  node scripts/parity/parity-dom.mjs Field          # Field 24/24 · FieldLabel 15/15 · InputClearButton 3/3
  node scripts/parity/parity-css.mjs Field
  ```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**InputClearButton（3/3 fixtures 全部「尺寸不符」20×20 vs 28×28）**

- **根因**：官方 `styles.button`（height:20px、flex-shrink:0）作为 Button 的 xstyle 最后应用；Vue 侧
  `.astryx-input-clear-button`(0,1,0) 被 Button 的
  `.astryx-button--icon-only[data-size='sm'] { height: var(--size-element-sm) }`(0,2,0) 反压 → 28px。
- **修法**：`InputClearButton.vue` 改为 `.astryx-button.astryx-input-clear-button[data-size]`(0,3,0)。
- **修复后**：3/3 ✅、最大差异率 0.000%。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- **现象**：`parity:visual:states` 的 TextInput 104 条失败：hover/active 全部「交互计划不可比」、
  focus-visible 差 14–29%；真机上客户端挂载后 Field 根丢失 `.astryx-field`，主题/消费者按稳定类
  覆写的样式失效。
- **根因**：`useFieldInputStyling` 的 `container` 总是输出 `{xstyle: undefined, className: undefined,
  style: undefined}`，经 `v-bind="fieldProps"` 落到 Field 根。`className` ∈ HTMLElement 被 Vue
  当作 DOM prop 走 `patchDOMProp`：`value == null && typeof el[key] === 'string'` → `el.className = ''`
  → 已合并的 `astryx-field` / `astryx-field--with-gap` 被清空。SSR 不 patch DOM → 首帧 L5 全绿。
- **修法**：
  1. `fieldParts.ts` 的 `container` 只输出有值的键（`xstyle`/`className`/`style` 各自判空）；
  2. `Field.vue` 显式声明 `className` prop（`FieldProps.className`，官方 `BaseProps` 的 className），
     与 `themeProps('field')` 稳定类、`astryx-field--with-gap`/`--has-width` 用数组（类）合并；
     `horizontal-labels` 分支同样合并。声明为 prop 后 `className` 不再走 attrs 的 DOM prop alias。
- **覆盖**：所有经 `useFieldInputStyling` 的控件（TextInput / TextArea / NumberInput / TimeInput /
  DateRangeInput / DateTimeInput 等）自动受益（它们的 `fieldProps` 仍带 `className: undefined`，
  但已由 Field 接管合并）。
- **验证**：L5 交互态 TextInput 104 ❌ → 0 ❌（141 条：105 ✅ / 36 ➖）；新增单测
  「客户端挂载保留 `.astryx-field`」与「containerClassName 与稳定类合并」（TextInput.test.ts），
  Field 侧另有 className 合并用例。

## 2026-11-28 合成排他性修复（StyleX 整对象替换 ↔ 扁平 CSS）

官方 `stylex.props(inputWrapperStyles.base, …, disabled, inputDisabledFocusStyles.*)` 中，
后出现的 `borderColor` / `boxShadow` 对象**整体替换** base 同名属性（inputStyles.stylex.ts
`:focus-within` 键随之消失；inputDisabledFocus.ts:14-104 各 ring 对象只保留自己的恢复条件）。
扁平 CSS 无法表达整对象替换，修复前共享 `.astryx-field-input__box:focus-within` / base 悬停
阴影规则在禁用态仍命中，census 里 multi-selector 禁用实例多出 `:focus-within` accent 边框、
`:focus-within` 焦点环、`:hover` 悬停阴影三行（oracle 只读 `:has(…)` 恢复行）。

修复（`inputStyles.css` + `Field.vue` 内联同步副本，保持一致）：

1. base 的两条 `:focus-within` 规则（含 forced-colors 变体）与 base 悬停阴影规则加
   `:where(:not(.astryx-field-input__ring[--nested|--self|--within|--input-focus],
   .astryx-field-input__box--pointer-restored-focus))` 排除（`:where()` 零特异度，
   级联行为不变）；悬停规则的排除列表同时覆盖
   `inputStatusHoverShadowStyles` 三个类（官方注释 "This boxShadow replaces the base one
   whole"）。
2. 新增共享类 `astryx-field-input__box--pointer-restored-focus`（官方
   `selectorPresentationStyles.pointerRestoredFocus`，Selector/MultiSelector 共用），
   声明排在状态规则之前（官方合成序 status 在其后，平级并列 status 获胜）；
   `inputStyles.ts` 导出 `inputPointerRestoredFocusClass`。

验证：census oracle 对比 multi-selector 全部件状态行 **0 差异**（修复前禁用态多 3 行、
status/ghost/secondary 悬停多 8 行）；input 家族（multi-selector/selector/text-input/
number-input/time-input）禁用态 `:focus-within`/`:hover` 行与 oracle 完全一致
（time-input 2 行 = 官方 withinRing 的 `:focus-within` 恢复，正确保留）；
`theme-editor-census-oracle-parity` 门禁维持 2/2。Field/MultiSelector vitest 96/96。
