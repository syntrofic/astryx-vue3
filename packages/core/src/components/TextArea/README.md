# TextArea（多行文本输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TextArea/) `src/TextArea/TextArea.tsx`（776 行）+ `TextArea.doc.mjs`
> 一致性报告：[docs/parity/TextArea.md](../../../../../docs/parity/TextArea.md)

Field 组合的多行文本输入：`<textarea>` 自带内部 padding，图标/状态/计数器为绝对定位 overlay（保留原生 resize 把手在真实右下角）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TextArea.vue` | SFC：wrapper/textarea/startIcon/endSlot/counter |
| `TextArea.types.ts` | `TextAreaProps` + 共享类型 |
| `../../composables/useInputContainer.ts` | 与 TextInput 等共用点击委托 |
| `TextAreaSurface.vue` | Field 外壳接线 |
| `TextArea.fixtures.ts` | parity:dom 输入（30 条） |
| `TextArea.test.ts` | SSR + 计数器 + 受控/非受控 + 交互 |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

同 TextInput：`value` 提供即受控（`v-model:value`），`defaultValue` 非受控；`update:value` + `change`；官方 `onChange(value, e)` prop 兼容。

## DOM 契约

- `.astryx-text-area`（wrapper，内部 padding 变量 `--_textarea-inline-padding`）+ `data-size`/`data-status`/`data-disabled`/`data-readonly`；
- `<textarea>` 带 id/name/aria/trait 属性；`.astryx-text-area__textarea` 为内部类；
- 角色 overlay：起止图标槽、Spinner、状态图标、字符计数器（`{count}/{limit}`；超限有 warning 图标与 `aria-invalid`）。

## 已登记偏差

同 TextInput：tooltip 变体（可聚焦按钮 + 可见浮层）与 disabledMessage tooltip 已接线（w16）；i18n 已接线（`TextArea.generated` 英文回退：计数器 `@astryx.textArea.counter`、error `@astryx.field.errorFallback`）；跨阈值 live region 播报（`charactersRemaining/OverLimit`）未移植。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/TextArea
node scripts/parity/parity-css.mjs TextArea
node scripts/parity/parity-dom.mjs TextArea
```
