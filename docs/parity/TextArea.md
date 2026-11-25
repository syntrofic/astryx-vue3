# TextArea 一致性报告

- 官方来源：`src/TextArea/TextArea.tsx`（776 行）+ `TextArea.doc.mjs`；依赖 `Field`、`inputStyles.stylex.ts`、`Icon`、`Spinner`、`characterCount`
- Vue 实现：`packages/core/src/components/TextArea/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（tooltip 变体与 disabledMessage 的可见浮层已接线（w16））
- 覆盖：fixtures 29 条：size 三档、rows、status 四态、statusVariant attached/detached、disabled/readonly、required/optional、label 隐藏、description、placeholder、maxLength 计数器四态（under/near/over/0 上限）、htmlMaxLength、spellcheck、width、键盘 trait、autocomplete、htmlName、autofocus、isLoading
- 已登记偏差：
  1. **状态提示**：可聚焦状态按钮支持悬停和键盘焦点；无悬停设备点击切换，失焦或 Escape 交回预览逻辑。输入与状态按钮引用浮层 ID。
  2. **禁用原因**：浮层定位在输入容器，输入通过 `aria-describedby` 引用禁用原因。禁用时悬停或键盘聚焦可查看。
  3. **i18n**：已接线。`registerEnglishFallback(TextArea.generated)` + `useComponentTranslator()`；计数器 `t('@astryx.textArea.counter', {count, limit})`（ICU `{count, number}/{limit, number}`）、error 隐藏文案 `t('@astryx.field.errorFallback')`。`@astryx.textArea.charactersRemaining/OverLimit` 属 live-region 播报（见下条，均无可见 DOM）。无 Provider 时英文回退。
  4. **字符计数播报**：输入时首次进入 80%–100% 区间会礼貌播报剩余数，进入超限区间会立即播报超限数。同一区间的连续输入只播报一次。
  5. **字符计量**：可见计数和播报共用 `utils/characters.ts`，按字素簇计数。
- 未覆盖：无（v-model:value、enterKeyHint/IME、paste、counter aria-invalid 由单测覆盖）。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：30/30 fixtures ❌「尺寸不符」，官方 800×94 而 Vue 800×56（`rows=5` 时 134 vs 56）。

**根因**：Vue 的 `.astryx-text-area` 包装盒误加了 Field 共享单行盒的定高类
`astryx-field-input__box--size-{size}`（= 官方 `inputRowSizeStyles`，只给单行输入用），把多行
textarea 的容器钉死在 28/32/36px；官方 TextArea 只应用 `inputWrapperStyles.base + textField +
styles.wrapper`（wrapper 是「裸定位上下文」，padding 归零，**不应用**单行定高）。

**修法**：`TextArea.vue` `wrapperClass` 去掉 `astryx-field-input__box--size-*`，尺寸内边距仍由
`.astryx-text-area__textarea--size-*` 承担（与官方 textareaSizeStyles 一致）。

**修复后**：30/30 ✅、最大差异率 0.000%。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。
