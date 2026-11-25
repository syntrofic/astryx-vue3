# Selector / SelectorOption（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/Selector/`
> （`Selector.tsx` 2558 行、`SelectorOption.tsx` 146 行、`hooks.ts` 874 行、`types.ts`、
> `optionShape.ts`、`selectableOptionEntries.ts`、`SelectorRowLayoutContext.ts`）。
> 一致性报告：`docs/parity/Selector.md`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `Selector.vue` | 公开组件；Field 盒 + 受控值 / aria 连线 / 事件 |
| `SelectorControl.vue` | 控件盒 + combobox + 浮层（listbox/搜索/分组/空态）+ 键盘模型 |
| `SelectorOption.vue` | 选项内容原语（官方 Item 组合的 DOM 等价） |
| `Selector.types.ts` / `SelectorOption.types.ts` | 官方类型逐条对齐 |
| `hooks.ts` | `useCombobox` / `useTypeahead` / typeahead 折叠匹配 / React 形状 id |
| `optionShape.ts` / `selectableOptionEntries.ts` / `utils.ts` | 官方内部工具逐行移植 |
| （无 `*.i18n.ts`） | 文案走共享 i18n：`useComponentTranslator` + `generated-english/Selector`（2026-11-25 替换） |
| `SelectorRowLayoutContext.ts` | InputGroup 内的行布局 context |
| `Selector.popoverStyles.ts` | 浮层表面视觉（官方 `usePopover` 的 surface）运行时注入；不在 SFC `<style>` 里，避免 parity:css 记多余属性 |

## props → 插槽 / 事件映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `options` | 同名 prop |
| `value` + `onChange(value)` | `value` + `emit('change', value)` + `update:value`（支持 `v-model:value`） |
| `changeAction(value)` | 同名 prop（异步变更；无乐观 pending 视觉） |
| `renderOption(option)` | 同名 prop，或 `#option="{option}"` 作用域插槽 |
| `renderValue(option)` | 同名 prop，或 `#value="{option}"` 作用域插槽 |
| `startIcon` | 同名 prop（语义名/组件/VNode） |
| `ref` | `defineExpose({el, focus, open, close})` |
| `onClick / onFocus / onKeyDown` | 原生事件 attrs（与官方一样落在 trigger button 上） |
| 其余原生 attrs | `attrs` 透传：`aria-*` / `data-*` 落 trigger；`class`/`style` 按官方契约被忽略（Field 家族不允许根样式，用 `container*` / `control*`） |

受控语义与官方一致：**没有 `defaultValue`**，`value` 省略即无选择；选择只回调，
由调用方回写。`hasClear` 时 `value` 放宽为 `string | null`。

## 行为要点（逐条对齐官方）

- 键盘（trigger）：`ArrowUp/Down` 打开并落点（已选项，否则首/尾启用项）、
  `Home/End/PageUp/PageDown`、`Enter/Space` 选中、`Escape` 关闭、`Tab` 关闭、
  `Delete/Backspace` 清除（`hasClear` 且关闭态）；`hasSearch` 时方向键模型在搜索框。
- typeahead（关闭态）：可打印字符按 750ms buffer 前缀匹配、同字母循环、NFD 折叠；
  匹配即提交并播报。
- 搜索模式：`hasSearch` 把 combobox 语义从 trigger 移到面板搜索框
  （`aria-activedescendant` 指向高亮 option，官方 comboboxes-4）。
- aria：`role=combobox` + `aria-haspopup=listbox` + `aria-expanded` +
  `aria-controls` + `aria-activedescendant`；只读态去掉 popup 相关属性并加
  `aria-readonly`；禁用态保留 tab stop + `aria-disabled`。
- 浮层关闭时（含 SSR）只输出惰性 `<template>` 哨兵（官方 usePopover 同语义），
  `aria-controls` 是悬空 id；Vue `useId()` 经 `useSelectorIds` 映射成 React 形状
  （`_R_0_` / `_R_0H1_`…），保证 L2 归一化一致。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）（详见 docs/parity/Selector.md）

1. **浮层实现**：复用 `../Layer`（anchor 定位 + light dismiss + Escape），官方是
   `usePopover` + `useSelectorPresentation`（含 adaptive/bottom-sheet、入场动画落点）。
   **已清（w13，2026-11-25）**：「选中项覆盖 trigger」的布局测量已按官方
   `useSelectedItemOffset` / `useSelectedItemOverlayMargin` 接线（测 listbox/选中项/anchor，
   负 `margin-block-start` clamp 到视口）+ 官方 Popover surface（背景/圆角/阴影）运行时注入。
   紧凑粗指针视口使用 BottomSheet，打开的表面保留到关闭。
2. **工具提示与清除**：`disabledMessage` 和 `statusVariant='tooltip'` 通过 Tooltip 渲染。
   `hasClear` 条件显示清除按钮，Tooltip 关联仍待浏览器对照。
3. **optimistic value**（`useOptimistic`）：`changeAction` 无 pending 视觉，
   `isBusy` 只反映 `isLoading`。
4. **Item 组件已落地但未接线**：`SelectorOption.vue` 仍内联官方 Item 的 DOM 等价结构
   （`astryx-item` + `data-density/data-align`），Item 的行样式只内联了落在
   Selector L3 spec 并集内的部分；`components/Item` 可用后替换（TEMP-PENDING）。
5. **indicator**：`Indicator` 子系统**已移植**（`components/Indicator`），SelectorOption 尚未接线，
   默认渲染 `check` 图标（TEMP-PENDING）。
6. **菜单按压/溢出测量**（`useMenuPress` / `useMenuOverflow` /
   `useHighlightedOptionScroll` 的共享测量）：用 click/hover + `scrollIntoView`（手势/测量子系统未移植）。
7. **i18n**：i18n 子系统**已移植**（`src/i18n`），本组件尚未接线，固定官方 en fallback 文案（TEMP-PENDING）。
8. **PanelSearchInput**：搜索行为最小实现（无内建清除按钮、无搜索行 xstyle 组合）。

### L5 交互态（2026-11-25，w13）：**已修至 0 ❌**

- secondary / ghost 的 focus-visible 环由「内缩」改回官方 `focusWithinOwner` 的
  `outline-offset: var(--focus-outline-offset)`（外侧环）；
- secondary / ghost 补 `:active` pressed 覆盖（官方 `interactionOverlayStyles` 的鼠标臂；
  hover 臂包 `@media (hover: hover)`、pressed 顺序在后）；
- 打开态：选中项覆盖 trigger 定位 + 浮层 surface + Teleport 场景的选项行尺寸类
  （原祖先限定选择器失效 → 行高 36px vs 官方 32px）。
- 证据：`node scripts/parity/parity-visual-states.mjs Selector` → 记录 105 ✅ / 0 ❌ / 36 ➖；
  `vitest run Selector` 全绿。详见 [docs/parity/Selector.md](../../../../../docs/parity/Selector.md)
  「L5 交互态修复记录」。

## 示例

```vue
<Selector
  label="Fruit"
  :options="['Apple', 'Banana', 'Cherry']"
  :value="fruit"
  @update:value="fruit = $event"
/>
```

```vue
<Selector
  label="Owner"
  :options="users"
  has-search
  :value="owner"
  @change="save"
>
  <template #option="{option}">
    <SelectorOption :icon="option.icon" :label="option.label" :description="option.email" />
  </template>
</Selector>
```
