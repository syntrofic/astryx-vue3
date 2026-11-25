# More Menu

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Action / MoreMenu · 官方源码 `MoreMenu`（204 行）

MoreMenu is a three-dot button that opens a list of actions. Use it for secondary actions that don't need to be always visible, like in table rows, card headers, or toolbars. Host `data-*` attributes reach the trigger button; its accessible name, `id`, and menu disclosure attributes stay component-owned.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `items` | `DropdownMenuOption[]` | ✅ | `` | Menu items: data array of actions, dividers, and sections. Same type as DropdownMenu items prop. |
| `label` | `string` |  | `'More options'` | Accessible label for the trigger button (aria-label) and tooltip text. |
| `variant` | `ButtonVariant` |  | `'ghost'` | Visual style variant of the trigger button. |
| `size` | `ButtonSize` |  | `'md'` | Size of the trigger button. Without it, the trigger takes the surrounding size (from a SizeProvider, ButtonGroup, or Toolbar), else md. |
| `icon` | `ReactNode` |  | `` | Override the default three-dot icon. Accepts any ReactNode. |
| `isDisabled` | `boolean` |  | `false` | Whether the menu trigger is disabled. |
| `placement` | `'above' \| 'below' \| 'start' \| 'end'` |  | `'below'` | Position of the menu relative to the trigger. Logical: start/end resolve against the menu's own inherited direction (RTL mirrors). |
| `alignment` | `'start' \| 'center' \| 'end'` |  | `'start'` | Alignment along the placement axis. Use 'end' to align the menu with the trigger's trailing edge, which is usually what an overflow menu wants. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'adaptive'` |  | `` | Presentation policy forwarded to DropdownMenu. `adaptive` keeps the anchored popover on pointer-based layouts and uses a BottomSheet on a compact touch screen: a coarse primary pointer, and a viewport narrower than the theme `md` breakpoint (768px by default) or shorter than 500px. Omitted, the menu is the anchored popover, and under a finger or a pen, on every device, its trigger opens as it is pressed (inside a scroll view, after the 150 ms content-touch delay), and the opening finger picks after moving 10 px. Pass 'popover' to keep the pointer behavior on every device, a 500 ms hold included. |
| `isMenuOpen` | `boolean` |  | `` | Controlled open state of the menu. Pair it with onOpenChange; without it, the menu manages its own open state. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback fired when the menu opens or closes. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`moremenu`、`overflow`、`kebab`、`dotmenu`、`threedot`、`ellipsis`、`dropdown`、`contextmenu`、`actionmenu`

## Vue 用法

# MoreMenu（三点溢出菜单）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/MoreMenu/)
> `MoreMenu.tsx`（195 行）、`index.ts`。
> 一致性报告：[docs/parity/MoreMenu.md](../../../../../docs/parity/MoreMenu.md)

`DropdownMenu` 的薄包装：三点图标触发器（ghost 变体、icon-only、`aria-label`）+ 溢出菜单。
行为/键盘/ARIA/定位全部来自 `DropdownMenu` 与 `Layer`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `MoreMenu.vue` | 组装 `DropdownMenu` 的 button 默认值（含 `tooltip=label` 透传）+ data-* 透传 |
| `MoreMenu.types.ts` | `MoreMenuProps` |
| `MoreMenu.fixtures.ts` | parity:dom 输入（9 条） |
| `MoreMenu.test.ts` | 4 用例（SSR 默认/变体/禁用、打开渲染行） |
| `index.ts` | `MoreMenu` + `MoreMenuProps` |
| `README.md` | 本文件 |

## 默认值

`label` 缺省 `t('@astryx.moreMenu.label')` = `'More options'`（`MoreMenu.generated` 英文回退）、`variant='ghost'`、`size='md'`、`isDisabled=false`、
图标默认 `moreHorizontal`（`useIcon` 解析成裸 `<svg>`，**没有** `astryx-icon` 包裹，与官方一致）、
`hasChevron=false`、`tooltip=label`。

## API 映射

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `items` | `items` | 与 DropdownMenu 的 items 同类型 |
| `label` / `variant` / `size` / `icon` / `isDisabled` | 同名 | trigger 按钮 |
| `placement` / `alignment` / `presentation` | 同名 | 转交 DropdownMenu（bottom-sheet 未移植） |
| `isMenuOpen` / `onOpenChange` | 同名 / 事件 | 受控/非受控 |
| `ref`（trigger button） | 组件 `ref` | |
| `xstyle` / `className` / `style` / `data-*` | `xstyle` / `className` / `style` 转交 DropdownMenu；`data-*` 放进 Button props（官方 `pickDataAttributes`） | |

## DOM 契约（官方 SSR）

```html
<button type="button" class="astryx-button" data-variant="ghost" data-size="md"
        data-elevation="none" data-astryx-pressable="" aria-haspopup="menu"
        aria-expanded="false" aria-controls="_R_0_" aria-label="More options"
        data-astryx-edge-comp="">
  <span>…svg（三点图标，无 astryx-icon 包裹）…</span>
  <span role="status" aria-live="polite">…</span>
</button>
<template></template>  <!-- DropdownMenu 的 Layer 哨兵（真实 Layer，关闭态） -->
<template></template>  <!-- Button tooltip 的 Layer 哨兵（真实 Tooltip/Layer，关闭态） -->
```

两个 `<template>` 都来自真实子系统：DropdownMenu 透传 `tooltip={isOpen ? undefined : button.tooltip}`
（官方同款），Button 内建 tooltip 在关闭态输出惰性哨兵；打开态 tooltip 被置空，只剩 DropdownMenu 的哨兵。
无手写 marker 补偿（`InertTemplate.ts` 已删除）。

## 已登记偏差

- `useSize`（SizeContext）未移植：`size` 缺省固定 `'md'`；
- i18n 已接线：`registerEnglishFallback(MoreMenu.generated)` + `useComponentTranslator()`；默认 label = `t('@astryx.moreMenu.label')`。

已清项（2026-11-25）：**tooltip 惰性 marker** —— MoreMenu 把 `tooltip: label` 透传 DropdownMenu，
DropdownMenu 按官方 `tooltip={isOpen ? undefined : button.tooltip}` 透传，Button 的 Tooltip/Layer 输出官方同形
`<template>` 哨兵与 `aria-describedby`；`InertTemplate.ts` 补偿已删除（见 `docs/parity/MoreMenu.md` #1）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/MoreMenu   # 4 tests
node scripts/parity/parity-css.mjs MoreMenu   # n/a（官方无自有样式）
node scripts/parity/parity-dom.mjs MoreMenu   # fixtures ✅ 9 / ❌ 0
```

## 一致性

# MoreMenu 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/MoreMenu/MoreMenu.tsx`（195 行）+ `index.ts`
- Vue 实现：`packages/core/src/components/MoreMenu/`
- 结论：DOM ✅（parity:dom 9 fixtures 全绿）/ 样式 n/a（官方无自有 StyleX 声明）/
  行为 ✅（4 用例）
- 覆盖：fixtures 9 条（默认 / size sm·lg / variant secondary·primary / 禁用 /
  自定义 label / 自定义图标 / 受控打开）。

## API / DOM 对照

| 官方 | Vue 版 | 说明 |
| --- | --- | --- |
| `<DropdownMenu button={{label, icon, variant:'ghost', size, isDisabled, tooltip, isIconOnly:true}} hasChevron={false} items>` | 同（`MoreMenu.vue` 组装 button 对象后交给 `DropdownMenu`） | 触发器 = ghost 图标按钮 + `aria-label` |
| 默认图标 `useIcon('moreHorizontal')` | `useIcon('moreHorizontal')` → `renderIconGlyph` 裸 `<svg>` | 与官方一致：**没有** `astryx-icon` 包裹 |
| `useSize(sizeProp, 'md')` | `props.size ?? 'md'` | SizeContext 未移植 |
| `pickDataAttributes(rest)` | 把调用方 `data-*` 放进 Button props | ✅ |
| `stableClassName('more-menu')`（作用于菜单元素） | `className` 透传给 DropdownMenu | ✅（SSR 不可见，打开态生效） |
| `label` 默认 `@astryx.moreMenu.label` = "More options" | `props.label ?? t('@astryx.moreMenu.label')`（`MoreMenu.generated` 英文回退） | ✅ |
| `isMenuOpen` / `onOpenChange` | 同（受控/非受控） | ✅ |

## 已登记偏差

| # | 项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | **tooltip 惰性 marker** | ✅ 已对齐（2026-11-25）：MoreMenu 把 `tooltip: label` 透传 DropdownMenu；官方 `tooltip={isOpen ? undefined : button.tooltip}` 的透传已实现在 DropdownMenu，Button 的 Tooltip/Layer 输出官方同形 `<template>` 哨兵与 `aria-describedby`；`InertTemplate` 补偿已删除。 | — |
| 2 | `useSize`（SizeContext）未移植 | 子系统缺失 | `size` 缺省固定 'md'（官方在 SizeContext 下会跟随上下文） |
| 3 | i18n 已接线 | `registerEnglishFallback(MoreMenu.generated)` + `useComponentTranslator()`；`label` 缺省为 `t('@astryx.moreMenu.label')` = "More options" | 有 Provider 时本地化；无 Provider 时为官方英文（DOM 不变） |

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/MoreMenu
node scripts/parity/parity-css.mjs MoreMenu   # n/a（官方无自有样式）
node scripts/parity/parity-dom.mjs MoreMenu   # fixtures ✅ 9 / ❌ 0
```

## 受控 / 非受控（w12-bugfix，2026-11-25）

- `isMenuOpen` 是 Boolean prop：Vue 会把「未传」转成 `false`。MoreMenu 原先直接把它透传给
  DropdownMenu，而后者用 `isMenuOpen !== undefined` 判定受控 → MoreMenu 在**未传**时被误判为
  「受控关闭」，点击只上报、菜单永远打不开（原先被 DropdownMenu 的本地翻转掩盖；w12 把
  DropdownMenu 改成官方受控语义 `isOpen = isControlled ? controlledIsOpen : internalIsOpen` 后暴露）。
- 修法：MoreMenu `withDefaults` 里显式 `isMenuOpen: undefined`（与 DropdownMenu 同款），保留
  「未传 = 非受控」；`MoreMenu.test.ts` 的交互用例（mount 后 click → `[role="menu"]` 出现）即回归。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。