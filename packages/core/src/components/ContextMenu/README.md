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
| `children` | 默认插槽或 `children` prop | trigger 区域（右键目标） |
| `items?: ContextMenuOption[]` | `items` | 数据模式 |
| `menuContent: ReactNode`（复合模式） | `#menu-content` 插槽（或 `menuContent` prop） | 与默认插槽分开 |
| `triggerAs` / `triggerXstyle` | 同名 | `'div'`（块）或 `'span'`（行内） |
| `menuWidth` / `size` / `label` / `isDisabled` | 同名 | |
| `onOpenChange` | `onOpenChange` 事件 | |
| `presentation` | `presentation` | adaptive 在紧凑粗指针视口打开 BottomSheet |
| `ref` | 组件 `ref` | `el` 指向 trigger，另有 `isOpen`、`show`、`hide` 和 `close` |
| `xstyle` / `className` / `style` | 同名 | 应用于菜单表面 |
| `aria-*` / `data-*` / 原生事件 | attrs | 应用于 trigger 包裹元素 |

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

触摸长按用本地计时器；溢出测量未移植（CSS 滚动，`tabindex` 恒 -1）；
关闭即卸载；动态宽度走 CSS 变量；i18n 已接线（`ContextMenu.generated` 英文回退）。详见 parity 报告。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/ContextMenu   # 7 tests
node scripts/parity/parity-css.mjs ContextMenu   # keys 12 · ✅ 11 · ⚠️ 1 · ❌ 0
node scripts/parity/parity-dom.mjs ContextMenu   # fixtures ✅ 8 / ❌ 0
```
