# DropdownMenu（下拉菜单族）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/DropdownMenu/)
> `DropdownMenu.tsx`（1978 行）、`DropdownMenuItem.tsx`、`DropdownMenuGroup.tsx`、
> `DropdownMenuDivider.tsx`、`DropdownMenuCheckboxItem.tsx`、`DropdownMenuRadioGroup.tsx`、
> `DropdownMenuRadioItem.tsx`、`DropdownMenuSubMenu.tsx`（1480 行）、`DropdownMenuContext.tsx`、
> `renderDropdownItems.tsx`、`menuItemRoles.ts`、`menuItemHover.ts`、`menuWidth.ts`、
> `MenuBottomSheet*.tsx`（未移植）。
> 一致性报告：[docs/parity/DropdownMenu.md](../../../../../docs/parity/DropdownMenu.md)
> （子组件同名报告见同目录）。

靠 trigger 打开的动作菜单族：trigger 是设计系统 `Button` 或调用方控件（作用域插槽 /
`renderTrigger`），菜单表面是 `role="menu"`，**定位、关闭栈、焦点与 Teleport 全部复用
`components/Layer`**。支持数据模式（`items`）与复合模式（默认插槽）两种写法，共用同一套
DOM 键盘路径（`useMenuKeyboard`）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `DropdownMenu.vue` | 根：trigger + `<Layer>` + 菜单表面 / header-footer regions / 焦点与键盘 / 溢出测量 |
| `DropdownMenuItem.vue` | `role="menuitem"` 行：图标 + 标签 + 描述 + 行尾内容；链接行是真正的 `<a>` |
| `DropdownMenuGroup.vue` | `role="group"` + `astryx-dropdown-menu-section-heading` 标题 |
| `DropdownMenuDivider.vue` | 委托 `Divider` + `astryx-dropdown-menu-divider` 主题类 |
| `DropdownMenuCheckboxItem.vue` | `role="menuitemcheckbox"`（默认不关闭菜单） |
| `DropdownMenuRadioGroup.vue` | `role="group"` + `aria-label`，provide 单选上下文 |
| `DropdownMenuRadioItem.vue` | `role="menuitemradio"`（默认选中即关闭；必须在组内） |
| `DropdownMenuSubMenu.vue` | `role="menuitem"` + `aria-haspopup/expanded/controls`，展开子 flyout（独立 Layer） |
| `useMenuKeyboard.ts` | 方向键/Home/End/typeahead/Enter·Space/Escape/Tab 的单一键盘路径（Vue 增补公开导出，ContextMenu 复用） |
| `menuContext.ts` | 菜单 / 单选组 / 根打开态 的 provide-inject |
| `menuItemRoles.ts` | 行选择器、`isModifiedClick`、`activateMenuItem`、禁用行不夺焦点 |
| `renderDropdownItems.ts` | 数据模式 → 组件 VNode（divider/section/叶子/子菜单） |
| `MenuRow.vue` / `MenuRow.types.ts` | **内部**：复用 `Item`，由菜单行提供 role、选中状态与链接行为 |
| `MenuIndicator.vue` / `MenuIndicator.types.ts` | **内部**：checkbox/radio 装饰指示器适配层（组合 `components/Indicator` 的默认 visual，官方 `useIndicator`） |
| `MenuIcon.ts` | **内部**：`renderIconSlot` 包装 |
| `RenderTrigger.ts` | **内部**：官方 `renderTrigger` 函数 prop 的渲染包装 |
| `*.types.ts` / `*.fixtures.ts` / `*.test.ts` / `index.ts` | 各组件 6 件套 |
| `README.md` | 本文件 |

## 默认值（与官方逐条一致）

- `hasChevron = true`（icon-only trigger 不显示 chevron）；`placement = 'below'`；`alignment = 'start'`；
  `presentation = 'popover'`（数据模式官方默认 `?? 'popover'`）。
- trigger Button 缺省 `{label: t('@astryx.dropdownMenu.label')}` = `'Menu'`（`DropdownMenu.generated` 英文回退）。
- `DropdownMenuItem`：`isDisabled=false`、`hasCloseOnSelect=true`、`variant='default'`。
- `DropdownMenuCheckboxItem`：`isDisabled=false`、`hasCloseOnSelect=false`。
- `DropdownMenuRadioGroup`：`hasCloseOnSelect=true`。
- `DropdownMenuSubMenu`：`isDisabled=false`、`hasSpinner=false`、`delay=150`、`hideDelay=200`、
  `presentation='adaptive'`（Vue 版按 flyout 呈现）。
- 行尺寸来自 trigger 按钮 `size`（`sm|md|lg`），`sm` 菜单的 checkbox/radio 控制件用 `sm`。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `button?: DropdownMenuButtonProps` | `button` | 设计系统 Button 作为 trigger |
| `renderTrigger?: (props) => ReactNode` | `#trigger="triggerProps"` 作用域插槽（也接受 `renderTrigger` 函数 prop） | 契约 ADR-5：函数型 children → 作用域插槽 |
| `items?: DropdownMenuOption[]` | `items` | 数据模式（divider/section/submenu） |
| `children`（复合模式） | 默认插槽或 `children` prop | 复合模式使用锚定菜单 |
| `header` / `footer` | `header` / `footer` prop 或 `#header` / `#footer` 插槽 | 菜单外、层内的 regions；有它时 trigger `aria-haspopup="dialog"` |
| `isMenuOpen` + `onOpenChange` | `isMenuOpen` + `onOpenChange` 事件 / `v-model:menu-open` | 受控/非受控 |
| `menuWidth` / `menuMaxHeight` | 同名 | 数字按 px；字符串原样（含 intrinsic 关键字 → `inline-size`） |
| `onClick` | `onClick` | trigger 点击（打开/关闭都算） |
| `ref`（DropdownMenuItem） | 组件 `ref` → 根元素 | |
| `button.ref`（官方 `Ref<HTMLButtonElement>`） | `button` 配置对象里的 `ref` 键：`VueRef<HTMLButtonElement>`（Vue `Ref` / 回调 / `{current}` 对象） | 与官方 `useMergedRefs(…, button.ref)` 一致：接收渲染出的 `<button>` 元素，卸载时清空 |
| `icon` / `endContent` / `label` / `description`（ReactNode） | prop（文本 / 图标名 / 组件）+ 同名插槽 | 插槽优先 |
| `onClick`（行） | `onClick` prop（**不是** emits） | 载荷与官方一致，含链接行的浏览器导航豁免 |
| `xstyle` / `className` / `style` / `aria-*` / `data-*` / 原生事件 | attrs 透传（`className` 也作为迁移别名 prop） | |

行/子组件的 `label`/`description`/`endContent` 类型为 `VNodeChild`（官方 `ReactNode`）：
文本/节点/组件直接作为 prop 渲染，或用 `#label` / `#description` / `#end-content` 插槽（插槽优先）。

## DOM 契约（逐字符对齐官方 SSR）

```html
<!-- trigger（Button） -->
<button class="astryx-button astryx-dropdown-menu__trigger …" data-variant="secondary"
        data-size="md" data-elevation="none" data-astryx-pressable=""
        aria-haspopup="menu" aria-expanded="false" aria-controls="_R_0_">…</button>
<template></template>   <!-- Layer 的惰性哨兵 -->

<!-- 行 -->
<div class="astryx-item astryx-dropdown-menu-item" data-size="md" data-density="balanced"
     data-align="center" role="menuitem" tabindex="-1" data-astryx-pressable="">…</div>
```

- 稳定类/`data-*` 是主题契约；内部元素只用 `astryx-dropdown-menu__*` / `astryx-dropdown-menu-item__*`。
- 行的结构：`[marker] [start-content span] [content span(label span + description span)] [end-content span]`。
- 菜单：`class="astryx-dropdown-menu" data-presentation="popover" role="menu" tabindex="-1|0"`。

## 键盘 / ARIA（官方逐步对照，详见 parity 报告）

Enter/Space/ArrowDown/ArrowUp 打开（ArrowUp 高亮末行）→ 键盘打开聚焦首行、指针打开聚焦容器 →
方向键 wrap、Home/End、typeahead（750ms、同字母循环）、Enter/Space 合成 click 激活、Escape 关闭、
Tab 关闭（有 header/footer 时在 header→菜单→footer 间循环）；行 `role=menuitem|menuitemcheckbox|menuitemradio`、
`tabindex=-1`、禁用 `aria-disabled` 且仍可被方向键/typeahead 找到。

## 示例

```vue
<script setup lang="ts">
import {
  DropdownMenu, DropdownMenuItem, DropdownMenuDivider, DropdownMenuGroup,
  DropdownMenuCheckboxItem, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSubMenu,
} from '@syntrofic/core/DropdownMenu';
</script>

<template>
  <!-- 数据模式 -->
  <DropdownMenu
    :button="{label: 'Actions'}"
    :items="[
      {label: 'Edit'},
      {type: 'divider'},
      {label: 'Delete', variant: 'destructive'},
    ]" />

  <!-- 复合模式 + 键盘/子菜单 -->
  <DropdownMenu :button="{label: 'View', size: 'sm'}" :is-menu-open="open"
                @open-change="open = $event">
    <DropdownMenuGroup title="Zoom">
      <DropdownMenuCheckboxItem label="Show archived" :value="archived"
                                @change="archived = $event" />
    </DropdownMenuGroup>
    <DropdownMenuDivider />
    <DropdownMenuRadioGroup :value="sort" label="Sort by" :on-change="v => (sort = v)">
      <DropdownMenuRadioItem value="newest" label="Newest" />
      <DropdownMenuRadioItem value="oldest" label="Oldest" />
    </DropdownMenuRadioGroup>
    <DropdownMenuSubMenu label="Share">
      <DropdownMenuItem label="Copy link" />
      <DropdownMenuItem label="Email" />
    </DropdownMenuSubMenu>
  </DropdownMenu>

  <!-- 自定义 trigger（作用域插槽） -->
  <DropdownMenu>
    <template #trigger="triggerProps">
      <button type="button" v-bind="triggerProps">Open</button>
    </template>
    <DropdownMenuItem label="Edit" />
  </DropdownMenu>
</template>
```

## 已登记偏差（完整表见 parity 报告）

数据模式的自适应策略可以使用 BottomSheet；触摸手势模型简化；关闭即卸载；
子菜单 flyout 用独立 Layer 而非内联 popover；drill-in 未移植；hover 焦点环未按输入模态抑制；
Item / Indicator 已改为复用（`MenuRow` 组合 Item，`MenuIndicator` 组合 Indicator 的默认 visual）；i18n 已接线（`DropdownMenu.generated` 英文回退）；动态值走 CSS 变量（ADR-4）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu   # 8 files / 40 tests
node scripts/parity/parity-css.mjs DropdownMenu   # keys 72 · ✅ 54 · ⚠️ 18（14 占位 + 4 动态值）· ❌ 0
node scripts/parity/parity-dom.mjs DropdownMenu DropdownMenuCheckboxItem \
  DropdownMenuDivider DropdownMenuGroup DropdownMenuItem DropdownMenuRadioGroup DropdownMenuSubMenu
# → fixtures ✅ 47 / ❌ 0
```
