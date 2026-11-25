# TextInput（单行文本输入）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TextInput/) `src/TextInput/TextInput.tsx`（641 行）+ `TextInput.doc.mjs`
> 依赖：`Field`（并行代理落地，无 FieldContext：连线全走 props）、`Field/inputStyles.css`、`Tip`/`Icon`/`Spinner`/`VisuallyHidden`/`Button`
> 一致性报告：[docs/parity/TextInput.md](../../../../../docs/parity/TextInput.md)

Field 组合的单行文本输入：label/description/status 外壳 + 可视控制盒 `.astryx-text-input` + 原生 `<input>`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TextInput.vue` | SFC：状态/aria/busy/clear/startIcon、wrapper + input |
| `TextInput.types.ts` | `TextInputProps` + Field 家族共享类型投影 + `textEntryTraitAttributes` |
| `../../composables/useInputContainer.ts` | 与其它输入共享点击委托，输入标签和组描述使用共享 ARIA 工具 |
| `TextInputSurface.vue` | 有 Field 盒子时包 `Field`，否则直接渲染控件 |
| `TextInputClearButton.vue` | 清除按钮（ghost sm icon-only `Button` + `.astryx-input-clear-icon`） |
| `TextInput.fixtures.ts` | parity:dom 输入（34 条） |
| `TextInput.test.ts` | SSR + 枚举 + 受控/非受控 + 交互 |
| `index.ts` | 导出组件与类型 |

## 受控 / 非受控

```vue
<!-- 受控（value 提供即受控，以 prop 为准） -->
<TextInput label="Name" :value="name" @update:value="name = $event" />
<TextInput label="Name" v-model:value="name" />

<!-- 非受控（defaultValue 初始值） -->
<TextInput label="Name" default-value="Ada" @update:value="onChange" />
```

`update:value` 载荷为字符串；`change` 载荷 `(value, event)`；官方 `onChange(value, e)` 也作为 prop 支持。

## DOM 契约

```html
<div class="astryx-field">
  <label class="astryx-field-label" for="ID">Name</label>
  <div class="astryx-field__input-status"> <!-- 内部类；Field 提供 -->
    <div class="astryx-text-input" data-size="md" data-status="error" data-disabled="disabled" data-readonly="readonly">
      <input id="ID" type="text" aria-describedby="…" aria-invalid="true" … />
      <span class="astryx-icon astryx-input-status-icon" data-size="md" data-status="error" data-color="error">…</span>
    </div>
    <div class="astryx-field-status" data-type="error" data-variant="attached">Bad</div>
  </div>
</div>
```

- 稳定类/属性：`.astryx-text-input` + `data-size`（始终）、`data-status`/`data-disabled`/`data-readonly`（仅对应值存在时）；状态图标 target 类 `.astryx-input-status-icon` + `data-status`。
- 共享盒子样式来自 `Field/inputStyles.css`（`.astryx-field-input__*` 内部类，L2 忽略）。

## 已登记偏差（详见 parity 文档）

- `statusVariant='tooltip'`：已接线（w16）——状态图标改为可聚焦 `<button>` + `Tooltip` sibling 浮层（hover/焦点/触摸 tap 打开），`aria-describedby` 指向浮层；
- `disabledMessage`：已接线（w16）——`Tooltip` sibling 锚定输入容器，禁用时 hover/焦点显示文案；
- i18n 已接线（`TextInput.generated` 英文回退）：清除按钮 `t('@astryx.textInput.clearLabel', {label})`、error 隐藏文案 `t('@astryx.field.errorFallback')`；无 Provider 时英文；
- 「点击 wrapper 聚焦」用简化的嵌套交互判定（官方 `useClickableContainer` 协议）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/TextInput
node scripts/parity/parity-css.mjs TextInput
node scripts/parity/parity-dom.mjs TextInput
```
