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
| `useSize(sizeProp, 'md')` | 共享 `useSize` | 显式尺寸优先，其次读取 SizeContext，默认 `md` |
| `pickDataAttributes(rest)` | 把调用方 `data-*` 放进 Button props | ✅ |
| `stableClassName('more-menu')`（作用于菜单元素） | `className` 透传给 DropdownMenu | ✅（SSR 不可见，打开态生效；2026 复审修正：去掉了与 `class-name` 重复的 `:class` attr，菜单元素不再出现 `class="astryx-more-menu astryx-more-menu"`） |
| `style`（BaseProps，作用于菜单元素） | `style` prop 透传给 DropdownMenu | ✅（2026 复审补齐：官方 `pick(..., 'xstyle'\|'className'\|'style')`，本地此前只在 attrs 兜底，已补为正式 prop；attrs.style 仍兜底非 prop 传法） |
| `label` 默认 `@astryx.moreMenu.label` = "More options" | `props.label ?? t('@astryx.moreMenu.label')`（`MoreMenu.generated` 英文回退） | ✅ |
| `isMenuOpen` / `onOpenChange` | 同（受控/非受控） | ✅ |

## 已登记偏差

| # | 项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | **tooltip 惰性 marker** | ✅ 已对齐（2026-11-25）：MoreMenu 把 `tooltip: label` 透传 DropdownMenu；官方 `tooltip={isOpen ? undefined : button.tooltip}` 的透传已实现在 DropdownMenu，Button 的 Tooltip/Layer 输出官方同形 `<template>` 哨兵与 `aria-describedby`；`InertTemplate` 补偿已删除。 | — |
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

MoreMenu 透传 DropdownMenu 触发器、按压窗口和触摸拖选。
