# TextInput 一致性报告

- 官方来源：`src/TextInput/TextInput.tsx`（641 行）+ `TextInput.doc.mjs`；依赖 `Field`（无 FieldContext，连线全走 props）、`Field/inputStyles.stylex.ts`、`useInputContainer`、`useInputStatusIcon`、`InputClearButton`、`textEntryTraits`、`Tooltip`、`Spinner`、`VisuallyHidden`
- Vue 实现：`packages/core/src/components/TextInput/`
- 结论：DOM ✅ / 样式 ✅ / 行为 ⚠️（`statusVariant='tooltip'` 与 disabledMessage 的可见浮层已接线（w16）；清除按钮 tooltip 已随 Button 接线完成）
- 覆盖：fixtures 35 条：6 种 type、3 种 size、4 种 status（含无 message 的 error fallback）、statusVariant attached/detached、disabled/readonly、required/optional、label 隐藏、description、placeholder、width、isLoading、键盘 trait、autocomplete、spellcheck、htmlName、autofocus。`hasClear` 两条（`clear-empty` / `clear-with-value`）：清除按钮经 Button 的 `tooltip="Clear"` 输出悬空 `aria-describedby` + 惰性 `<template>` 哨兵，L2 归一化后与官方一致（w9-button-tooltip）；清除行为（渲染条件/回调）另由单测覆盖。
- 已登记偏差：
1. **状态提示**。可聚焦的状态按钮支持悬停和键盘焦点。无悬停设备点击切换，失焦或 Escape 恢复预览逻辑。输入与状态按钮都引用提示内容 ID。
2. **禁用原因**：浮层定位在输入容器，输入通过 `aria-describedby` 引用禁用原因。禁用时悬停或键盘聚焦可查看。
  3. **i18n**：已接线。`registerEnglishFallback(TextInput.generated)` + `useComponentTranslator()`；清除按钮 `t('@astryx.textInput.clearLabel', {label})`、无 message 的 error 隐藏文案 `t('@astryx.field.errorFallback')` = "Invalid value"。无 Provider 时英文回退，DOM 不变。
  4. **useMobileKeyboard**：实际输入元素已使用共享键盘 composable，触摸设备聚焦时按键盘位置维护可见性。
  5. **changeAction 乐观值**：用本地 pending 状态表达 busy；官方 `useOptimistic/useTransition` 的调度差异不影响 SSR/DOM。
  6. **InputGroup / horizontal-labels**：走官方 `useFieldInputStyling` 的 `hasFieldBox` 判定；InputGroup 落地后可自动生效（尚未有集成测试）。
- `hasClear` 已有 `clear-empty` 和 `clear-with-value` 用例。0.7.23 的 `InputClearButton` 在可访问名称已包含本地化提示时不再追加描述。受控与非受控、`v-model:value`、清除、IME Enter 守卫和 EnterKeyHint 由单测覆盖。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- **现象**：`parity:visual:states` 中 hover/active 全部「交互计划不可比」（Vue 侧命中元素与目标
  身份不一致）、focus-visible 差 14–29%。真机影响：客户端挂载后 Field 根丢失 `.astryx-field`，
  主题/消费者按稳定类覆写的样式失效。
- **根因**：`useFieldInputStyling` 的 `container` 总是输出 `className: undefined`，经
  `v-bind="fieldProps"` 落到 Field 根；`className` ∈ HTMLElement 被 Vue 当 DOM prop 写回
  （`el.className = ''`），把已合并的稳定类清空。SSR 不受影响 → 首帧 L5 全绿。
- **修法**：① `Field/fieldParts.ts` 的 `container` 只输出有值的键；② Field 显式声明
  `className` prop（`FieldProps.className`）并与 `themeProps('field')`/内部修饰类合并。
  本组件的 Field 组合点（`fieldProps` 里的 `className`）自动生效，无需再删键。
- **验证**：L5 交互态本组件全部 ✅；新增单测「客户端挂载保留 .astryx-field」+「containerClassName
  与稳定类合并」。
