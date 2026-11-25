# Dropdown Menu Checkbox Item

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

A checkable menu item (role="menuitemcheckbox") that toggles an independent boolean. Use for on/off options inside a DropdownMenu; for a one-of-N choice use DropdownMenuRadioGroup.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `ReactNode` |  | `` | Primary label text identifying the item. |
| `description` | `ReactNode` |  | `` | Secondary description text displayed below the label. |
| `icon` | `ReactNode \| IconType` |  | `` | Icon to display before the label; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `value` | `boolean` |  | `` | Whether the item is checked. Controlled; pair with onChange. |
| `onChange` | `(checked: boolean) => void` |  | `` | Callback fired with the next checked state when the item is toggled. |
| `isDisabled` | `boolean` |  | `false` | Whether the item is disabled. A disabled item stays in the accessibility tree as disabled (aria-disabled), and the arrow keys and typeahead reach it so keyboard users find it. The pointer highlight skips it, and activation is blocked. |
| `hasCloseOnSelect` | `boolean` |  | `false` | Whether toggling the item closes the menu. Checkbox items default to staying open so several can be toggled in a single session. |
| `ref` | `React.Ref<HTMLElement>` |  | `` | Ref forwarded to the row root, the element carrying role="menuitemcheckbox". Register the row with an element-keyed observer or overlay. |
| `endContent` | `ReactNode` |  | `` | Content to render after the label and description, such as a keyboard shortcut hint or badge. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# DropdownMenuCheckboxItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/DropdownMenuCheckboxItem.tsx（256 行）`
- Vue 实现：`packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.vue`
- 结论：DOM ✅（parity:dom 6 fixtures）/ 样式 ✅（计入 DropdownMenu 的 parity:css 聚合，见
  [DropdownMenu.md](DropdownMenu.md)）/ 行为 ✅（见 `DropdownMenuCheckboxItem.test.ts`）
- 覆盖：未选/选中（aria-checked + data-checked）/ 禁用 / 描述 / 图标 + 行尾内容
- 已登记偏差：见 [DropdownMenu.md](DropdownMenu.md) 的偏差 1–13（bottom-sheet/触摸手势/
  layer 宿主/Item 与 已改为复用 components/Indicator（Wave 8）/i18n 等，均为菜单族共性）
- 未覆盖：
  - parity:dom 只比较 SSR 关闭态（菜单内容永不进 SSR，与官方一致）；
  - 打开态的交互由 `.test.ts` 覆盖。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu/DropdownMenuCheckboxItem.test.ts
node scripts/parity/parity-dom.mjs DropdownMenuCheckboxItem    # fixtures 全绿
```

## L5 视觉回归修复记录（w11-final，2026-11-25）

**修复前**：6/6 ❌「尺寸不符」800×40（官方）vs 800×36（Vue）；`with-description` 56 vs 52。
差异率 0.000%（尺寸不同时无法逐像素配对），证据图见
`docs/visual/artifacts/DropdownMenu__DropdownMenuCheckboxItem/`。

**根因（覆盖方向 / 选择器作用域越界，不是 token 错）**：官方 `DropdownMenuCheckboxItem` 的
`xstyle` 只组合 `focusOutlineStyles` + 自身 `styles.root` + `menuRowCornerStyles` +
`menuPressLitRowStyle`，**没有** `DropdownMenuItem.menuItemStyles.root` /
`Item` 的 `itemSizeStyles[menuSize]`；它的行高等于 Item 基座 density=balanced 的
`paddingBlock: spacing-2 (8px)` × 2 + marker 指示器 24px = **40px**。
Vue 侧把 `DropdownMenuItem.tsx` 的 `itemSizeStyles` 翻译成挂在**四类菜单行共享的主题类**
`.astryx-dropdown-menu-item` 上的复合选择器
`.astryx-item.astryx-dropdown-menu-item[data-size='md'] { padding-block: 6px }`，
CheckboxItem / RadioItem 行也带该主题类，于是被错误地压成 6px（24+12=36）。
L2 看不到（内部类被归一化丢弃）、L3 看不到（声明集齐全、只是作用域过宽），只有 L5 的
尺寸检查能发现——与 `docs/02-porting-conventions.md` §15 的「覆盖方向」同一类问题。

**修法（根因修复，不写死高度）**：把「官方带 itemSizeStyles 的行」用内部修饰类标出来，
size padding 只在修饰类存在时生效：

- `DropdownMenuItem.vue` / `DropdownMenuSubMenu.vue`（官方 triggerSizeStyles）模板加
  `class="astryx-dropdown-menu-item--sized"`；
- 选择器改为
  `.astryx-item.astryx-dropdown-menu-item.astryx-dropdown-menu-item--sized[data-size='…']`
  （保持复合选择器表达覆盖方向；修饰类是内部 BEM 类，L2 归一化忽略、L5 无渲染影响）；
- CheckboxItem / RadioItem 不加该修饰类 → 回到官方组合：只有 Item density 的 8px
  padding + 指示器高度，行高恢复 40/56px。

**修复后**：
- `node scripts/parity/parity-visual.mjs DropdownMenuCheckboxItem` → **6/6 ✅、最大差异率 0.000%**；
- 回归：`DropdownMenu` 17/17 ✅、`DropdownMenu/DropdownMenuItem` 12/12 ✅、
  `DropdownMenuSubMenu` 7/7 ✅、`DropdownMenuRadioGroup` 3/3 ✅（均 0.000%）；
- `parity:dom DropdownMenu*` 42/42 ✅；`parity:css DropdownMenu` 0 ❌（⚠️ 均为既有声明面占位/动态值）；
- `vitest run packages/core/src/components/DropdownMenu/` → 8 files / 40 tests ✅。

**未新增**：无 token 改动、无写死高度、无阈值调整；`components/Indicator` 尺寸令牌本身正确
（`boxSizeStyles.md` = 24×24，与官方逐像素一致），本次未改 Indicator 源码。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。