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
| `placement` / `alignment` / `presentation` | 同名 | 转交 DropdownMenu |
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

- `size` 由 `useSize` 解析，未传时继承 SizeContext，最后回退 `'md'`；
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
