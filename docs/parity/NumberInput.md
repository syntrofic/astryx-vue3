# NumberInput 一致性报告

**0.7.23 复核**　单行高度随字号放大。精细指针下显示步进按钮时，至少为两个图标、分隔线和上下边框留出空间。粗指针下使用普通行高。11 项样式检查全部通过。

- 官方来源：`src/NumberInput/NumberInput.tsx`（1625 行）+ `numberInputCommit.ts`（147）+ `numberParser.ts`（378）+ `NumberInput.doc.mjs`
- Vue 实现：`packages/core/src/components/NumberInput/`
- 结论：长按步进、按压层和共享字段错误报告已接入。此前的 DOM 和样式结果为历史基线，最新焦点和读屏路径待核验。
- 覆盖：fixtures 32 条：value null/0/负数/小数、三档 size、min/max/step、isIntegerOnly、units、hasNumberSteppers（含 min/max 边界 aria-disabled）、hasClear、status 四态、statusVariant、disabled/readonly、loading、htmlName、width、autocomplete、autofocus
- 已登记偏差：
  1. **长按步进重复**：按官方 500ms 延迟、250ms 起每次 ×0.9、下限 50ms 更新长按草稿，结束时提交一次。接入指针捕获、笔的选区保护、上下文菜单中断和例外点击抑制。禁用或只读时撤掉草稿并冻结本次长按。真实指针输入待核验。
  2. **草稿和拒绝**：共享 `useEntryErrorReport` 处理调用方错误消息优先级、拒绝去重、事件内回调和 prop 引起的回调。Field 状态和持续挂载的 alert 按场景分工。约束变化重新评估已进入拒绝态的草稿，新值可替换旧拒绝。
  3. **状态与禁用提示**：可聚焦的状态按钮支持触摸；禁用原因锚定外层容器，输入使用 `aria-describedby` 指向 Tooltip。组内继承禁用、尺寸和 ARIA 标签。
  4. **i18n（已接线，2026-11-25）**：`Invalid number` / `Increment {label}` / `Decrement {label}` / `Clear {label}` 走共享 translator（`generated-english/NumberInput`），`locale` 走 `useLocale()`。
  5. **numberParser/numberInputCommit**：逐行复刻官方源码（含 unicodeDigits），仅 `Locale` 类型本地化。
  6. **pressable（usePressFeedback）**：步进按钮接入共享按压注册与 `backgroundImage` 叠层。
- hasClear 的 L2 parity 已覆盖（`clear-null` / `clear-with-value`）：清除按钮的 `tooltip="Clear"` 经 Button 输出悬空 `aria-describedby` + `<template>` 哨兵，与官方一致。
- 未覆盖：键盘 ArrowUp/Down、wheel、Enter/blur 提交、clear 回调、aria-valuenow/valuetext 由单测覆盖。

---

## locale 格式化（Wave 9）

- 官方 `NumberInput.tsx:746` 的 `useLocale()`：本仓库 `NumberInput.vue` 的 `LOCALE = 'en'`
  常量改为 `useLocale()`，可编辑文本/解析/拒绝消息使用 Provider locale。
- 静息显示保持 `String(value)`（官方 `formattedValue = formatValue?.(value) ?? String(value)`），
  即 `ar-SA` 下静息值仍是 `1234.5`——与官方一致，避免本地数字破坏表单序列化。

## L5 交互态修复记录（w12-bugfix，G31，2026-11-25）

- 本组件经 `useFieldInputStyling` → `<Field>` 组合输入外壳：客户端挂载后曾因
  `className: undefined` 被 Vue 当 DOM prop 写回而丢失 Field 根稳定类（`.astryx-field`）。
- 修法在共享层完成：`Field/fieldParts.ts` 的 `container` 只输出有值的键 + Field 显式接管
  `className` prop 合并（见 `docs/parity/Field.md`）。本组件的 Field 组合点无需单独改动。
- **验证**：见 `docs/visual/report-states.md`（受影响控件全部 ✅）。

## 运行时行为核对（2026-11-27，runtime parity）

- 本轮 NumberInput 未发现需要改写的组件逻辑；中断工作树中的 `useSize` 正确改从
  `SizeContext` 导入，已保留。entry-error 的「同一拒绝恰好报告一次」既有测试保持通过。
- 共享 `useEntryErrorReport` 修正 `isSameEntryError` 为官方 union-keys 比较（不再只遍历
  左侧 keys），防止非标准 extra-key 错误对象被误判相同而漏报；标准 `{kind,text}` 行为不变。
- `NumberInput.test.ts` 当前 21 例通过。验证：`parity:dom NumberInput` 31/31 ✅；
  `parity:css NumberInput` 14/14 ✅ / 0 ❌。
