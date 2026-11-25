# NumberInput（数字输入 + 步进）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/NumberInput/) `NumberInput.tsx`（1628 行）+ `numberInputCommit.ts`（147）+ `numberParser.ts`（365）+ `NumberInput.doc.mjs`
> 一致性报告：[docs/parity/NumberInput.md](../../../../../docs/parity/NumberInput.md)

数字输入的草稿编辑模型：编辑期间保留原始文本，在 Enter/blur 提交；非法文本保留并显示拒绝；范围外 clamp；支持 min/max/step/isIntegerOnly/formatValue/units/步进按钮。

## 文件

| 文件 | 内容 |
| --- | --- |
| `NumberInput.vue` | SFC：草稿/提交/拒绝、步进、wheel、aria、wrapper |
| `NumberInput.types.ts` | `NumberInputProps` + `NumberInputEntryError` + `EntryErrorBehavior` |
| `NumberInput.numberParser.ts` / `NumberInput.numberInputCommit.ts` / `NumberInput.unicodeDigits.ts` | 官方源码逐行复刻 |
| `NumberInput.step.ts` | `getSteppedValue`/`getEffectiveStep` |
| `NumberInputSurface.vue` / `NumberInputClearButton.vue` | Field 表面和清除按钮，输入外壳使用共享点击委托 |
| `NumberInput.fixtures.ts` | parity:dom 输入（31 条） |
| `NumberInput.test.ts` | SSR + 弹步 + 提交/clamp/拒绝 + 受控/非受控 |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

`value`（number | null）提供即受控；`defaultValue` 非受控；`update:value` 载荷 number/null（清除时 null）。

## DOM 契约

```html
<div class="astryx-number-input" data-size="md" data-status="error" data-disabled="disabled">
  <input role="spinbutton" aria-valuemin aria-valuemax aria-valuenow aria-valuetext
         inputmode="decimal" type="text" />
  <span class="astryx-number-input__units">GB</span>
  <input type="hidden" name="qty" /> <!-- formatValue 或 blur 保留草稿时 -->
  <div role="alert" aria-live="assertive">…</div>
  <div class="astryx-number-input__steppers">
    <button type="button" tabindex="-1" aria-label="Increment Qty" aria-disabled=…>…</button>
    <button type="button" tabindex="-1" aria-label="Decrement Qty" aria-disabled=…>…</button>
  </div>
</div>
```

- 步进按钮在 `(pointer: coarse)` 下 `display:none`（官方 affordance 策略）。
- 图标：`numberInput:stepperDown`（increment 旋转 180°）。

## 已登记偏差

鼠标和笔长按步进时先显示草稿，松开时提交一次。步进按钮使用共享按压反馈，笔长按期间保护选区。数字格式和内建文案读取 i18n Provider。共享 `useEntryErrorReport` 处理错误消息优先级与回调去重，Field 状态区和 assertive alert 按使用场景播报。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/NumberInput
node scripts/parity/parity-css.mjs NumberInput
node scripts/parity/parity-dom.mjs NumberInput
```
