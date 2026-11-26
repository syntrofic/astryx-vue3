# ContextMenu 一致性报告

当前实现与 DropdownMenu 共用键盘导航，支持 PageUp/PageDown 和禁用行导航。首次打开时等待 Layer 呈现，再在所属文档中聚焦首个启用行。重复右键定位保留本次打开前的焦点，菜单关闭后保留挂载。上述改动仅对照源码。

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ContextMenu/ContextMenu.tsx`（1000 行）
  + `ContextMenu/index.ts`（含 ContextMenu* 别名 re-export）
- Vue 实现：`packages/core/src/components/ContextMenu/`
- 历史验收：DOM ✅（parity:dom 8 fixtures 全绿）/ 样式 ✅（keys 12 · ✅ 11 · ⚠️ 1 · ❌ 0）/
  行为 ✅（7 用例）
- 覆盖：fixtures 8 条（数据模式 / triggerAs=span / 禁用 / menuWidth / size / label /
  复合模式 / className）。

## 键盘 / ARIA 对照

| 行为 | 官方 | Vue 版 | 状态 |
| --- | --- | --- | --- |
| 触发 | 右键 `contextmenu`；触摸长按（iOS 不合成 contextmenu） | 同（共享 `useLongPress` 判定） | ✅ |
| 定位锚点 | trigger 内 1px `<span aria-hidden>`，left/top = 光标局部坐标；菜单相对它定位（随内容滚动） | 同（Layer `mode="context"` 锚定该 span） | ✅ |
| 键盘触发 | Shift+F10 / Menu 键（clientX/Y=0 且 detail=0）→ 锚到 trigger 左下 | 同 | ✅ |
| 菜单 ARIA | `role="menu"`、`aria-label`（默认 "Context menu"）、`tabindex=-1` | 同 | ✅ |
| 方向键 / Home / End / typeahead / Enter / Space / Escape / Tab | 与 DropdownMenu 共用 useListFocus + useTypeahead | 同（复用 `useMenuKeyboard`） | ✅ |
| 打开焦点 | 首行（键盘与指针都移入） | 同 | ✅ |
| 关闭焦点 | 还给打开前聚焦的元素 | 同（`previouslyFocused`） | ✅ |
| 禁用 | 不拦截原生右键菜单 | 同 | ✅ |
| 行组件 | index.ts 别名 re-export DropdownMenu 家族（ContextMenuItem*）；行布局组合 `Item` | 同（从 `../DropdownMenu` 公开 index re-export；行由 `MenuRow` → `Item` 渲染，与官方同构） | ✅ |
| 行 DOM | `role="menuitem*"` + `astryx-item astryx-dropdown-menu-item` + `data-size` / `data-density` / `data-align`（Item 默认值） | 同（`renderContextItems.ts` → `DropdownMenuItem` → Item；parity:dom 的 DropdownMenuItem fixtures 覆盖行 DOM） | ✅ |

## Layer 复用方式

- 表面用 `<Layer mode="context" :anchor="cursorAnchorEl" placement="below" alignment="start">`：
  定位/关闭栈/Escape/outside press/Teleport 全部复用 Layer；`lightDismiss` 对应官方
  `popover="auto"`，`dismissOnEscape`/`dismissOnOutsidePress` 对应关闭栈行为。
- SSR：关闭态只输出 `<template>`，与官方一致（parity:dom 比较到 trigger + 锚点 + marker）。

## Item 复用（经 DropdownMenu 自动受益）

`renderContextItems.ts` 渲染 `DropdownMenuItem` / `DropdownMenuSubMenu`，它们把行布局
交给 `Item`（`MenuRow.vue` 适配层）。因此 ContextMenu 的行结构、density/align、
按压反馈、链接根（`as` = Link 组件 + `href`）与 DropdownMenu 完全同源，
没有本目录的行布局副本；`docs/parity/DropdownMenu.md` 的「Item 复用」一节同样适用。

## 已登记偏差

| # | 项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | **bottom-sheet / adaptive 未接线** | **TEMP-PENDING（W10-A03：`useAdaptivePresentation` + BottomSheet 已移植，菜单表面待接线）** | 手机无 action sheet；sheet 样式已翻译（`astryx-context-menu--sheet`）待接回 |
| 2 | 触摸长按 | 共享长按和手势计数，排除打开手势的兼容 mousedown | 菜单内新按压由共享模型跟踪高亮和释放 |
| 3 | **菜单溢出测量未移植**（官方 `useMenuOverflow` 决定 touch-action/tabindex） | 观察器子集未移植 | 始终 `tabindex=-1`、`touch-action: pinch-zoom`；CSS 已提供滚动 |
| 4 | **关闭即卸载**（官方 keepsMountAfterShow） | Layer 裁剪 | 内容状态不保留 |
| 5 | **动态宽度走 CSS 变量**（`popoverCustomWidth`） | ADR-4 已批准 | parity:css 1 个 ⚠️ |
| 6 | 菜单背景/阴影由菜单元素自身绘制（官方由 popover surface 绘制） | 无独立 popover 表面 | 视觉等价 |
| 7 | i18n 已接线：`label ?? t('@astryx.contextMenu.label')`（`ContextMenu.generated` 英文回退） | 已替换内联英文 | 有 Provider 时本地化；无 Provider 时为 `Context menu`（DOM 不变）。`@astryx.dropdownMenu.back` 未使用：Vue 版无菜单钻入导航 |

## 未覆盖 / 后续

- 触摸长按的单测（jsdom 无真实 Touch 序列，只做结构/A11y 断言）；
- bottom-sheet 呈现与手势捕获。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/ContextMenu
node scripts/parity/parity-css.mjs ContextMenu   # keys 12 · ✅ 11 · ⚠️ 1 · ❌ 0
node scripts/parity/parity-dom.mjs ContextMenu   # fixtures ✅ 8 / ❌ 0
```

## props API 差异（审计残留说明）

- **联合分支**：官方 `ContextMenuProps` 为判别联合
  `{items; menuContent?: undefined} | {items?: undefined; menuContent}`。本地
  `ContextMenu.types.ts` 已对齐为同形联合（`ContextMenuProps`），原运行时宽化别名
  `ContextMenuRuntimeProps` 删除，`ContextMenu.vue` 直接声明联合类型。
- **行/内容类型为渲染器适配（2026-11-26 核实登记）**：`label`/`description`/`endContent`/
  `menuContent`/`children` 为 `VNodeChild`（官方 `ReactNode`）；`icon` 为 Vue `Component`
  （官方 `ComponentType<SVGProps> | ReactNode`）；`onClick` 参数为原生 DOM `MouseEvent`
  （官方 React 合成事件）；`items` 递归差异全部由以上三类构成。`triggerXstyle`/`xstyle`
  为精确 `XStyle`（官方 .d.ts 为 `any`——比官方更严格，有意保留）。
  注：ContextMenu* 行组件是 DropdownMenu 家族的 re-export（与官方 alias 结构一致），
  Checkbox/Radio 行的 `label`/`description`/`endContent` 宽化随 DropdownMenu 一并生效。
