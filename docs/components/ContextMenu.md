# Context Menu

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Action / ContextMenu · 官方源码 `ContextMenu`（1049 行）

A context menu that appears on right-click at the cursor position. Wraps trigger content as children.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | The trigger area: right-click on this content to open the menu. |
| `items` | `ContextMenuOption[]` |  | `` | Data-driven menu entries. Pass exactly one of `items` or `menuContent`. Each entry is one of: an action item `{label, onClick?, icon?, isDisabled?, variant?, items?}` (nested `items` open a flyout in popover presentation and drill into a new view in bottom-sheet presentation; variant `"destructive"` renders it in the error color), a divider `{type: "divider"}`, or a section `{type: "section", title?, items: [...action items]}`. |
| `menuContent` | `ReactNode` |  | `` | Custom JSX menu content for compound mode. Pass exactly one of `menuContent` or `items`. |
| `menuWidth` | `number \| string` |  | `'160px'` | Custom menu width. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size of menu items: controls padding density. |
| `label` | `string` |  | `'Context menu'` | Accessible name for the menu surface, announced when it opens. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback fired when the menu opens or closes. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'adaptive'` |  | `'popover'` | Presentation policy. `popover` opens at the pointer position, `bottom-sheet` always uses an action sheet, and `adaptive` uses the BottomSheet on a compact touch screen: a coarse primary pointer, and a viewport narrower than the theme `md` breakpoint (768px by default) or shorter than 500px. |
| `isDisabled` | `boolean` |  | `false` | When true, right-click shows the native browser context menu instead. |
| `triggerXstyle` | `StyleXStyles \| StyleXStyles[]` |  | `` | Styles applied to the trigger wrapper. Accepts `stylex.create()` values, not inline style objects. |
| `triggerAs` | `'div' \| 'span'` |  | `'div'` | The element the trigger wrapper renders as. 'div' is a block; 'span' an inline wrapper, so a reference inside prose can own a context menu without breaking the text flow. |

**关键词**：`contextmenu`、`right-click`、`menu`、`popover`、`actions`、`context`

## Vue 用法

# ContextMenu（右键菜单）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/ContextMenu/)
> `ContextMenu.tsx`（1000 行）、`ContextMenuItem.doc.mjs`、`index.ts`（ContextMenu* 别名 re-export）。
> 一致性报告：[docs/parity/ContextMenu.md](../../../../../docs/parity/ContextMenu.md)

右键（或触摸长按）在光标位置打开的菜单。trigger 包裹元素内放一个 1px 的
`aria-hidden` 光标锚点，菜单用 `<Layer mode="context">` 锚定它 —— 因此菜单随内容滚动，
并由浏览器 CSS anchor positioning 自动翻转；定位/关闭栈/焦点全部复用 `components/Layer`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ContextMenu.vue` | trigger 包裹元素 + 光标锚点 + `<Layer>` + `role="menu"` 表面 + 长按/关闭/焦点 |
| `ContextMenu.types.ts` | `ContextMenuProps` + 数据模型别名（ContextMenuItemData 等） |
| `ContextMenu.fixtures.ts` | parity:dom 输入（8 条） |
| `ContextMenu.test.ts` | 7 用例（SSR 结构 / 打开 / Escape / 禁用 / onOpenChange / 长按标记） |
| `renderContextItems.ts` | 数据模式 → VNode（divider/section/叶子/子菜单；官方同函数，Vue 侧私有副本） |
| `index.ts` | 导出 ContextMenu + ContextMenu* 行别名（与官方 index 对齐） |
| `README.md` | 本文件 |

行/子菜单组件直接复用 DropdownMenu 家族（官方 index 同样把它们改名 re-export）：
`ContextMenuItem`、`ContextMenuDivider`、`ContextMenuGroup`、`ContextMenuCheckboxItem`、
`ContextMenuRadioGroup`、`ContextMenuRadioItem`、`ContextMenuSubMenu`。

## 默认值

`triggerAs='div'`、`size='md'`、`label` 缺省 `t('@astryx.contextMenu.label')` = `'Context menu'`（`ContextMenu.generated` 英文回退）、`isDisabled=false`、
`presentation='popover'`、菜单最小宽度 `160px`（由 `menuWidth` 覆盖）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `children` | 默认插槽 | trigger 区域（右键目标） |
| `items?: ContextMenuOption[]` | `items` | 数据模式 |
| `menuContent: ReactNode`（复合模式） | `#menu-content` 插槽（或 `menuContent` prop） | 与默认插槽分开 |
| `triggerAs` / `triggerXstyle` | 同名 | `'div'`（块）或 `'span'`（行内） |
| `menuWidth` / `size` / `label` / `isDisabled` | 同名 | |
| `onOpenChange` | `onOpenChange` 事件 | |
| `presentation` | `presentation` | bottom-sheet/adaptive 退化为 popover（TEMP-PENDING） |
| `ref` | 组件 `ref` | `defineExpose({isOpen, show, hide, close})` |
| `xstyle` / `className` / `style` / `aria-*` / `data-*` / 事件 | attrs 透传（菜单元素） | trigger 的 `data-testid` 单独作用于包裹元素 |

## DOM 契约（官方 SSR）

```html
<div class="astryx-context-menu__trigger">
  <slot/>                                    <!-- 右键区域 -->
  <span aria-hidden="true" class="astryx-context-menu__cursor-anchor"
        style="left:0px;top:0px;"></span>
</div>
<template></template>                         <!-- Layer 惰性哨兵 -->
```

打开后表面：`<div role="menu" aria-label="Context menu" class="astryx-context-menu"
data-presentation="popover" tabindex="-1">`（`themeProps('context-menu')` 契约）。

## 行为

- 触发：`contextmenu`（`preventDefault`）；Shift+F10/Menu 键（clientX/Y=0 且 detail=0）锚到
  trigger 左下；触摸长按 500ms（移动 >10px 取消，iOS 不会合成 contextmenu）。
- 键盘/ARIA：与 DropdownMenu 共用 `useMenuKeyboard`（方向键 wrap、Home/End、typeahead、
  Enter/Space 合成 click、Escape 关闭、Tab 关闭）；打开时焦点进第一行；关闭时焦点还给
  打开前聚焦的元素。
- 关闭栈：Escape / outside press 由 Layer 处理，一次只关栈顶。

## 已登记偏差

bottom-sheet/adaptive 未移植；触摸长按用本地计时器；溢出测量未移植（CSS 滚动，`tabindex` 恒 -1）；
关闭即卸载；动态宽度走 CSS 变量；i18n 已接线（`ContextMenu.generated` 英文回退）。详见 parity 报告。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/ContextMenu   # 7 tests
node scripts/parity/parity-css.mjs ContextMenu   # keys 12 · ✅ 11 · ⚠️ 1 · ❌ 0
node scripts/parity/parity-dom.mjs ContextMenu   # fixtures ✅ 8 / ❌ 0
```

## 一致性

# ContextMenu 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ContextMenu/ContextMenu.tsx`（1000 行）
  + `ContextMenu/index.ts`（含 ContextMenu* 别名 re-export）
- Vue 实现：`packages/core/src/components/ContextMenu/`
- 结论：DOM ✅（parity:dom 8 fixtures 全绿）/ 样式 ✅（keys 12 · ✅ 11 · ⚠️ 1 · ❌ 0）/
  行为 ✅（7 用例）
- 覆盖：fixtures 8 条（数据模式 / triggerAs=span / 禁用 / menuWidth / size / label /
  复合模式 / className）。

## 键盘 / ARIA 对照

| 行为 | 官方 | Vue 版 | 状态 |
| --- | --- | --- | --- |
| 触发 | 右键 `contextmenu`；触摸长按（iOS 不合成 contextmenu） | 同（长按 500ms 本地计时器，移动 >10px 取消） | ✅（实现方式见偏差） |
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
| 2 | **触摸长按**用本地计时器（500ms/10px）实现 | 官方 `useLongPress` + 手势计数器未移植 | 语义等价；无原生手势抢占处理 |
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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。