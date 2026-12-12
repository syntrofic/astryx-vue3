# Tooltip — hover/focus 提示

- 官方来源为 `@astryxdesign/core@0.7.23` 的 `src/Tooltip/Tooltip.tsx`、`useTooltip.tsx` 和 `tooltipPresentInterest.ts`。
- Vue 实现：`packages/core/src/components/Tooltip/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽（纯文本 → `<span tabindex=0>`；元素 → `display:contents` 包裹） |
| `anchorRef` | 支持 `anchorRef` 和 `anchor`。无默认插槽时使用外部锚点。 |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` / `delay` / `hideDelay` | 同名 props（默认 above / center / 200 / 0） |
| `focusTrigger` / `touchTrigger` / `isEnabled` | 同名 props |
| `isOpen` / `isDefaultOpen` | 同名 props（`isOpen` 为受控；默认 undefined 才非受控） |
| `hasHoverIndication` | 同名 prop（`'auto'` 仅纯文本触发器显示虚线指示） |
| `onOpenChange` | `@open-change`。需要受控状态时传入 `:is-open` 并在回调中更新它。 |
| `useTooltip` | 返回 `ref`、`interactionRef`、`positionRef`、`anchorId`、`describedBy`、`renderTooltip`、`show` 和 `hide`。 |

`defineExpose`：`isOpen`、`show`、`hide`、`toggle`、`describedBy`、`id`、`el`。

`delay` 与 `hideDelay` 使用 JS 计时器。`hideDelay=0` 时保留 100ms，方便指针移到提示上。

## 0.7.23 的无障碍描述

```vue
<Tooltip content="保存后会同步给所有协作者">
  <button type="button" aria-describedby="shortcut">保存</button>
</Tooltip>
<span id="shortcut">快捷键 Ctrl+S</span>
```

挂载后，按钮先引用 `shortcut`，再引用提示内容。首次显示前，隐藏的 `span` 提供描述。
显示时浮层内容接替同一个 ID，关闭后保留该内容。`role="tooltip"` 在外层，使用独立的 ID。
传入 `id` 可以指定描述节点的 ID。多个触发器要使用各自的 ID。

当元素触发器的可访问名称与纯文本提示相同时，已有 `aria-describedby` 保持不变。
`Text` 和 `Heading` 的截断提示也会避免重复描述。它们延迟加载提示组件时，
通过 `TooltipPresentInterestContext` 交接触发加载的 hover、焦点或已完成的轻点。

## 行为说明

- `show()` 保持提示并播报已渲染的文本，`hide()` 关闭提示。
- 焦点环来自共享 `focusOutlineStyles.focusVisible`，为满足 L3 以运行时样式表注入
  （见 `tooltipFocusStyles.ts`）。

parity：CSS ✅ / DOM ✅（7 fixtures）。
