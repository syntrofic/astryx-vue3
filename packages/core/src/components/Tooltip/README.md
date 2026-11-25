# Tooltip — hover/focus 提示

- 官方来源：`src/Tooltip/Tooltip.tsx`（407 行）+ `useTooltip.tsx`（1062 行，
  核心子集）+ `tooltipPresentInterest.ts`
- Vue 实现：`packages/core/src/components/Tooltip/`

## API 映射

| 官方 | Vue |
| --- | --- |
| `children` | 默认插槽（纯文本 → `<span tabindex=0>`；元素 → `display:contents` 包裹） |
| `anchorRef` | `anchor` prop（提供且无默认插槽 = sibling 模式） |
| `content`（ReactNode） | `content` prop 或 `content` 具名插槽 |
| `placement` / `alignment` / `delay` / `hideDelay` | 同名 props（默认 above / center / 200 / 0） |
| `focusTrigger` / `touchTrigger` / `isEnabled` | 同名 props |
| `isOpen` / `isDefaultOpen` | 同名 props（`isOpen` 为受控；默认 undefined 才非受控） |
| `hasHoverIndication` | 同名 prop（`'auto'` 仅纯文本触发器显示虚线指示） |
| `onOpenChange` | `@open-change`（同时提供 `@update:open` 便于 `v-model:open`） |
| `useTooltip` | 同名 composable（`isOpen`、`show`、`hide`、`toggle`、`scheduleShow/Hide`、`cancelHide`），`ref` / `renderTooltip` 由 Vue 组件渲染承担 |

`defineExpose`：`isOpen`、`show`、`hide`、`toggle`、`describedBy`、`id`、`el`。

延迟：官方用 JS 计时器（`delay` / `hideDelay`），v0.7.17 没有 CSS `--hover-delay`
变量；Vue 同语义，`hideDelay=0` 时保留 100ms hover 桥接（WCAG 1.4.13）。

## 接线指引：替换 Text/Link 的最小等价 Tooltip

`Text/TruncationTooltip.vue` 与 `Link/LinkTooltip.vue` 是 Tooltip 落地前的
「最小等价物」。替换方式（sibling 模式）：

```vue
<!-- 旧：<TruncationTooltip :anchor="rootEl" :content="full" :placement="p" /> -->
<Tooltip
  :anchor="rootEl"
  :content="fullText"
  :placement="placement"
  hide-delay="0"
/>
```

- `anchor` = 旧 `anchor`；`content` = 旧 `content`；
  `placement` = 旧 `placement`（`LayerPlacement`）。
- Text/Heading 晚挂载时交接首次 hover、聚焦或完成的 tap，随后由 Tooltip 监听触发器。
- Tooltip 会自行写 `aria-describedby`（sibling 模式写到锚点，卸载时恢复原值），
  `TruncationTooltip` 里手写的 describedby/role tooltip/定位代码应整体删除。

## 已登记偏差

- `show()` 建立持有状态，并播报已渲染的文本。
- `tooltipPresentInterest`（Lab 懒挂载）未移植。
- 焦点环来自共享 `focusOutlineStyles.focusVisible`，为满足 L3 以运行时样式表注入
  （见 `tooltipFocusStyles.ts`）。

parity：CSS ✅ / DOM ✅（7 fixtures）。
