# Dropdown Menu

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Action / DropdownMenu · 官方源码 `DropdownMenu`（6109 行）

Action menu with a trigger button and anchored, bottom-sheet, or adaptive presentation.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `button` | `DropdownMenuButtonProps` |  | `{ label: 'Menu' }` | Props for the trigger button (Button props except onClick). Mutually exclusive with `renderTrigger`. |
| `renderTrigger` | `(props: DropdownMenuTriggerProps) => ReactNode` |  | `` | Render the control the menu hangs off — an IconButton, a chip, an avatar, a list row — instead of the built-in Button. Spread the given props onto it: they carry the press model (a mouse opens on press-down, a finger or a pen opens as it presses), the keyboard opens, the toggle click, and `aria-haspopup`/`aria-expanded`/`aria-controls`/`id`; the menu is then named by that control through `aria-labelledby`. Mutually exclusive with `button`. |
| `items` | `DropdownMenuOption[]` | ✅ | `` | Array of menu entries. Each entry is one of: an action item `{label, onClick?, href?, target?, rel?, icon?, description?, endContent?, isDisabled?, variant?, hasCloseOnSelect?, id?}` (`href` makes the row a real link, so a modified click keeps the browser's meaning; variant `"destructive"` renders it in the error color; `endContent` holds trailing content such as a keyboard-shortcut hint; `id` is the row's stable React key, needed only when the array reorders or filters), a divider `{type: "divider"}`, or a section `{type: "section", title?, id?, items: [...action items]}`. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'adaptive'` |  | `` | Presentation surface for data-driven items. 'popover' stays anchored, 'bottom-sheet' always renders the actions in a modal BottomSheet, and 'adaptive' uses a BottomSheet on compact coarse-pointer layouts while remaining anchored elsewhere. Compound children currently support popover only. Omitted, the menu is anchored, and under a finger or a pen, on every device, its trigger opens as it is pressed (inside a scroll view, after the 150 ms content-touch delay), and the opening finger picks after moving 10 px. Pass 'popover' to keep the pointer behavior on every device, a 500 ms hold included. |
| `isMenuOpen` | `boolean` |  | `` | Controlled open state for the menu. Mounting with true renders the menu open without moving focus into it; focus moves to the first item only when the menu opens after mount. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback fired when the open state changes. |
| `menuWidth` | `number \| string` |  | `` | Minimum width for the popover presentation. Length values may grow for content; intrinsic and CSS-wide keywords select the preferred inline size. Every form is capped to the available viewport space. Defaults to matching the trigger width up to that cap. |
| `menuMaxHeight` | `number` |  | `` | Maximum height in pixels for the popover presentation, for a menu that must fit its rows. Lifts the default 300px cap; the viewport still bounds it. |
| `header` | `ReactNode` |  | `` | Content above the rows and outside the menu itself — a filter field, a toggle. A menu holds only its rows, so a control that is not a row goes here or in `footer`, never among the rows. It keeps its own keys and presses. With a header or footer the popover is a modal dialog around the menu: Tab and Shift+Tab move through the header, the menu and the footer and wrap at either end, and Escape closes. The bottom sheet shows it above the actions. |
| `footer` | `ReactNode` |  | `` | Content below the rows and outside the menu itself — a "Create" button. Tab from the menu moves into it, and Tab past its last control wraps to the start of the dialog (see `header`). The bottom sheet shows it below the actions. |
| `placement` | `'above' \| 'below' \| 'start' \| 'end'` |  | `'below'` | Popover placement relative to the trigger. Ignored by the bottom-sheet presentation. Logical: start/end resolve against the menu's own inherited direction (RTL mirrors). |
| `alignment` | `'start' \| 'center' \| 'end'` |  | `'start'` | Popover alignment along the placement axis. Ignored by the bottom-sheet presentation. Logical: start/end follow the menu's own inherited direction (RTL mirrors). |
| `onClick` | `() => void` |  | `` | Callback fired for accepted trigger activation. The trailing click from the same press that light-dismissed the menu is ignored. |
| `hasChevron` | `boolean` |  | `true` | Whether to show a chevron icon on the trigger button. Set to false for icon-only triggers. |
| `children` | `ReactNode` |  | `` | Compound-mode menu content: DropdownMenuItem, DropdownMenuDivider, DropdownMenuSubMenu (a flyout on a laptop, a drilled-in view with a Back row on a phone), and the selectable items. Mutually exclusive with `items`. |

**关键词**：`dropdown`、`menu`、`popover`、`select`、`actions`、`contextmenu`、`overflow`、`kebab`、`menubutton`

## Vue 用法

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
| `MenuRow.vue` / `MenuRow.types.ts` | **内部**：官方 `Item` 的「父级 role」DOM 复刻（`Item` 已移植，菜单行仍内部复刻，TEMP-PENDING 接线） |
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
| `children`（复合模式） | 默认插槽 | |
| `header` / `footer` | `header` / `footer` prop 或 `#header` / `#footer` 插槽 | 菜单外、层内的 regions；有它时 trigger `aria-haspopup="dialog"` |
| `isMenuOpen` + `onOpenChange` | `isMenuOpen` + `onOpenChange` 事件 / `v-model:menu-open` | 受控/非受控 |
| `menuWidth` / `menuMaxHeight` | 同名 | 数字按 px；字符串原样（含 intrinsic 关键字 → `inline-size`） |
| `onClick` | `onClick` | trigger 点击（打开/关闭都算） |
| `ref`（DropdownMenuItem） | 组件 `ref` → 根元素 | |
| `icon` / `endContent` / `label` / `description`（ReactNode） | prop（文本 / 图标名 / 组件）+ 同名插槽 | 插槽优先 |
| `onClick`（行） | `onClick` prop（**不是** emits） | 载荷与官方一致，含链接行的浏览器导航豁免 |
| `xstyle` / `className` / `style` / `aria-*` / `data-*` / 原生事件 | attrs 透传（`className` 也作为迁移别名 prop） | |

行/子组件的 `label`/`description`/`endContent` 为 `string` 时直接渲染；任意节点用
`#label` / `#description` / `#end-content` 插槽。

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

bottom-sheet/adaptive 未移植（退化 popover）；触摸手势模型简化；关闭即卸载；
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

## 一致性

# DropdownMenu 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/DropdownMenu/`：
  `DropdownMenu.tsx`（1978 行）、`DropdownMenuItem.tsx`（335）、`DropdownMenuGroup.tsx`（126）、
  `DropdownMenuDivider.tsx`（85）、`DropdownMenuCheckboxItem.tsx`（256）、
  `DropdownMenuRadioGroup.tsx`（124）、`DropdownMenuRadioItem.tsx`（242）、
  `DropdownMenuSubMenu.tsx`（1480）、`DropdownMenuContext.tsx`（178）、`renderDropdownItems.tsx`（130）、
  `menuItemRoles.ts`（99）、`menuItemHover.ts`（56）、`menuWidth.ts`（30）、
  `MenuBottomSheet*.tsx`（未移植，见偏差）
- Vue 实现：`packages/core/src/components/DropdownMenu/`
- 结论：DOM ✅（parity:dom 47 fixtures 全绿，含 7 个子组件单元）/ 样式 ✅（keys 72 · ✅ 54 · ⚠️ 18 · ❌ 0；
  ⚠️ = 14 处声明面占位（bottom-sheet/drill-in 等未移植子系统）+ 4 处动态值）/ 行为 ✅（41 用例，见 `*.test.ts`）
- 指示器：已接入 `components/Indicator`（官方 `useIndicator('checkbox'|'radio')`），
  `MenuIndicator.vue` 只做 menu 侧适配（marker 位置 + `dropdown-menu-radio` 主题目标）
- 覆盖：fixtures 47 条（`DropdownMenu` 14 + 子组件 33）；variants：button variant/size/isIconOnly/
  isDisabled/hasChevron/placement/alignment/menuWidth/menuMaxHeight/header-footer（单测）/
  controlled-open/className；数据模式的 divider/section/子菜单/链接行/描述/图标/行尾内容。

## 键盘 / ARIA 对照（官方逐步核对）

| 行为 | 官方 | Vue 版 | 状态 |
| --- | --- | --- | --- |
| 行布局 | 四个菜单组件都直接组合 `<Item role="menuitem*">`（结构/密度/对齐/截断/按压由 Item 提供） | 同：`MenuRow.vue` 组合 `../Item`，行根 + marker/startContent/label/description/endContent 由 Item 渲染（不再内联复刻） | ✅ |
| trigger ARIA | `aria-haspopup`（有 header/footer 时 `dialog`）、`aria-expanded`、`aria-controls` | 同 | ✅ |
| 打开键 | Enter / Space / ArrowDown / ArrowUp（ArrowUp 打开时高亮最后一行） | 同（`handleTriggerKeyDown`） | ✅ |
| 指针打开落点 | 聚焦菜单容器本身，不预选行 | 同（`focusAfterOpen`） | ✅ |
| 键盘打开落点 | 第一行（ArrowUp：最后一行） | 同 | ✅ |
| 方向键 | ArrowDown/ArrowUp，wrap（末行→首行） | 同 | ✅ |
| Home / End | 首/末行（不 wrap） | 同 | ✅ |
| typeahead | 前缀匹配（折叠大小写/音标/斜线字母/土耳其 ı）、750ms 缓冲、同字母循环 | 同（`useMenuKeyboard` + `nextTypeaheadBuffer`） | ✅ |
| Enter / Space | 合成 click（携带修饰键，detail=0）激活聚焦行；auto-repeat 不激活 | 同（`activateMenuItem`） | ✅ |
| Escape | 关闭菜单（关闭栈，一次一层） | 同（Layer 关闭栈；菜单键盘路径也调用 closeMenu） | ✅ |
| Tab | 无 header/footer：关闭菜单，焦点回 trigger 后浏览器继续；有 header/footer：header→菜单→footer 循环 | 同（`moveDialogTab`） | ✅ |
| 子菜单 | ArrowRight/Enter/Space 打开并聚焦第一行；ArrowLeft/Escape 只收拢本层；hover 延迟开合 | 同（`DropdownMenuSubMenu.vue`） | ✅（flyout 宿主见偏差） |
| 行 role | `menuitem` / `menuitemcheckbox` / `menuitemradio`；行 `tabindex=-1`；禁用行 `aria-disabled` 且仍可被方向键/typeahead 到达 | 同（role/aria-checked/tabindex 透传给 Item，`aria-disabled` 由 Item 依 `isDisabled` 输出） | ✅ |
| 行内 Enter/Space | 合成 click（经菜单容器） | 同 | ✅ |
| 按下反馈 | `usePressFeedback` → `data-astryx-pressable` / `data-astryx-press="on|fading"`；行按下绘制 `--_menu-row-active-paint` | 同（Item 在交互行上展开共享 `pressableProps`；行本身不再重复安装控制器） | ✅ |
| 链接行 | 修饰键/中键点击交给浏览器（新标签页），菜单仍关闭；`target="_blank"` 自动补 `noopener noreferrer`；`draggable=false`；禁用行保留 `role`/`tabindex` 但无 `href` | 同（`MenuRow` 以 `as` = Link 组件 + `href` 让 Item 走 linkRoot，`computeTargetAndRel` 由 Item 执行） | ✅ |
| hover 高亮 | 鼠标移动把焦点移到行上（单一焦点高亮，不另画 `:hover`） | 同（`MenuRow` pointermove） | ✅ |
| 菜单命名 | `aria-label`（Button label）/ 自定义 trigger 用 `aria-labelledby=triggerId` | 同 | ✅ |

## Layer 复用方式

- 菜单表面用 `<Layer mode="context" :anchor="triggerEl" ...>`：定位（CSS anchor）、
  共享关闭栈（Escape/outside press 一次只关栈顶）、Teleport 到最近安全宿主、
  inset 变量、入场动画落点全部复用 `components/Layer`，没有二次实现。
- `light-dismiss` / `dismiss-on-escape` / `dismiss-on-outside-press` 直接映射官方
  `popover="auto"` + 关闭栈语义；`menuMaxHeight` / `menuWidth` 转成 Layer `xstyle`
  与菜单元素的 CSS 变量（官方 popoverViewport / popoverCustomWidth 形态）。
- 子菜单 flyout 同样是独立 `<Layer>`（`placement="end"`），层内重新 `provide`
  菜单上下文，使叶子行的关闭沿栈逐层传播到根（官方 nestedMenuContext 同义）。
- SSR：关闭态 Layer 只输出惰性 `<template>`，与官方完全一致（parity:dom 均比较到）。

## 交互态 L5 修复记录（w12-bugfix，2026-11-25）

| # | 现象（L5 交互态） | 根因 | 修法 |
| --- | --- | --- | --- |
| G28 | `open` 全量失败：Vue 侧浮层 1262×1174（视口默认位置），官方 113×155 | `<Button :ref="setTriggerEl">` 给到的是组件实例；`instanceof HTMLElement` 把实例丢掉 → `triggerEl=null` → Layer 无 anchor、trigger 无 `anchor-name` | 新增 `Layer/resolveAnchor`（`$el` / `defineExpose({el})` / 元素），默认 Button、`renderTrigger`、`#trigger` 作用域插槽三条路径全部解析；Layer 对 `anchor` prop 再做一层防御；Popover/Tooltip 同类点一并修 |
| G27 | `open/pointer` 16 条：菜单「闪一下就没了」 | 按下即打开后，同一交互的 click 是 invoker/light-dismiss 的关闭手势 | 打开期间 trigger 写 `popovertarget`（invoker 上的 click 不算 light dismiss）+ pressed-open 的 click `preventDefault()` 取消 invoker toggle；受控模式 `setOpen` 只上报不本地翻转（官方 `isControlled ? controlledIsOpen : internalIsOpen`） |
| — | `open/keyboard` 强差异 470px：首行缺焦点环 | 官方四个菜单行组件把 `focusOutlineStyles.focusVisible` 放进 Item xstyle；Vue 只有 `:focus` 叠层、缺 `:focus-visible` 描边 | `DropdownMenuItem.vue` 补 `.astryx-item.astryx-dropdown-menu-item:focus-visible`（四类行共用该内部类） |
| — | `open` header/footer 3 个 fixtures 软差异（max 5.9%，footer 底部无表面/阴影） | ① Vue 无条件渲染空 header/footer 区域（官方 `isRenderable` 才渲染）→ 多出 8px 内边距；② 区域框模式表面（背景/圆角/阴影）仍画在菜单元素上，footer 区域落在表面外 | ① `hasHeaderRegion`/`hasFooterRegion` 按官方 `isRenderable`（null/boolean/空串不算，slot 存在即渲染）；② `.astryx-dropdown-menu__regions-frame` 绘制 popover 表面，`__in-frame` 菜单透明 |
| — | trigger 打开态底色偏亮（软差异 maxΔ≈12） | `.astryx-dropdown-menu__trigger-open`(0,1,0) 被 Button 的 `.astryx-button:hover`(0,2,0) 反压 → 缺 pressed 叠层 | 复合选择器 `.astryx-button.astryx-dropdown-menu__trigger-open[data-variant]`(0,3,0) 显式表达官方「triggerOpen 后应用」的顺序（docs/02 §15） |

- 验证：`node scripts/parity/parity-visual-states.mjs DropdownMenu` → **0 ❌**（默认矩阵 86 条：
  83 ✅ / 0 ❌ / 3 ➖；单独运行 43 条同样 0 ❌）。收口前为 ❌ 47（hover 1 / active 15 / open 31）。
- 新增回归用例：`DropdownMenu.test.ts`「resolves the Button trigger ref to its DOM element and
  invoker-guards the opening click」（断言 exposed triggerEl 是 DOM 元素、打开后 invoker 属性存在、
  pressed-open click 被 `preventDefault` 且菜单保持打开）。

## 样式契约

- 根稳定类：菜单 `astryx-dropdown-menu` + `data-presentation="popover"`；行
  `astryx-item astryx-dropdown-menu-item` + `data-size` / `data-density` / `data-align`
  （destructive：`data-variant`；禁用：`data-disabled`）；分组标题
  `astryx-dropdown-menu-section-heading`；分隔线 `astryx-divider astryx-dropdown-menu-divider`；
  子菜单图标 `astryx-dropdown-menu-indicator-icon`；radio 指示器
  `astryx-radio-indicator astryx-dropdown-menu-radio`；checkbox 指示器
  `astryx-checkbox-indicator`（三者由 `components/Indicator` 的默认 visual 渲染，
  菜单只声明行内位置 `astryx-dropdown-menu-item__marker` 与 radio 的菜单主题目标）。
- 内部元素一律 `astryx-dropdown-menu__<part>` / `astryx-dropdown-menu-item__<part>`
  （BEM 内部类，不参与 parity）。
- 菜单表面背景/圆角/阴影：官方由 Popover 的 surface 层绘制，Vue 版没有独立
  popover 表面，改为在 `.astryx-dropdown-menu` 上绘制同一组声明（视觉等价，见偏差）。

## Item 复用（技术债清理：行布局不再内联复刻）

官方 `DropdownMenuItem` / `DropdownMenuCheckboxItem` / `DropdownMenuRadioItem` /
`DropdownMenuSubMenu` 四个组件都直接组合 `Item`。Vue 版原先用一个内部
`MenuRow.vue` 复刻 Item 的「父级 role」分支 DOM；Item 落地后已改为**直接组合
`../Item`**（`MenuRow.vue` 保留为菜单族适配层），DOM 由 Item 渲染：

- 删除：MenuRow 自建的行结构（start/content/label/description/end 的手拼 span）、
  手写 `data-density="balanced"` / `data-align="center"`、自建 `usePressFeedback`
  调用、自写的 `target/_blank → noopener` 拼接与禁用链接处理。
- 保留（菜单独有的部分）：`astryx-dropdown-menu-item` 主题类 + `data-size` /
  `data-variant`（对应官方 `themeProps('dropdown-menu-item', {size, variant})`）、
  修饰键/中键点击的浏览器导航判定、hover 聚焦（`focusMenuItemOnHover`）、
  禁用行 `mousedown` 不夺焦点；`xstyle` 现在透传给 Item（官方同样的组合点）。
- 链接行根元素：`as` = `Link` 的 `SafeLink` + `href`（官方 `isLinkRoot`），
  因此 `_blank` 的 `rel` 由 Item 的 `computeTargetAndRel` 同时补
  `noopener` + `noreferrer`；禁用链接行保留 `role` / `tabindex=-1` 但无 `href`。
  新增 fixtures `link-row-blank-no-rel` / `link-row-disabled` 锁定这两条官方行为。
- 收益：`ContextMenu` 经 `renderContextItems.ts` → `DropdownMenuItem` 自动获得
  同一行语义；Checkbox/Radio 的 `aria-checked`、marker 裸子元素顺序与官方逐字符一致
  （parity:dom 子组件 fixtures 全绿）。

## 已登记偏差

| # | 项 | 原因 | 影响 |
| --- | --- | --- | --- |
| 1 | **bottom-sheet / adaptive 呈现未接线** | **TEMP-PENDING（W10-A03：`useAdaptivePresentation` + BottomSheet 已移植，菜单表面待接线）** | 手机上不出现 action sheet；桌面/键盘/ARIA 行为不变。官方 bottom-sheet 的样式已翻译进 SFC（`__sheet-*` 类）待接回 |
| 2 | **触摸按压模型简化**：保留行内 `data-astryx-press` 反馈与「鼠标按下即打开」，手指长按打开走 click；`useMenuPress` 的 release-under-finger 选中、`holdEntranceInput` 入场期点击吞噬、`gestureCounter` **TEMP-PENDING（G1：菜单手势 hook 未移植，手势内核已落地）**。**指针路径已最小收口（w12-bugfix / G27）**：打开期间 trigger 写 `popovertarget`（popover invoker）+ 属于本次按压的 click `preventDefault()`，菜单不会再被浏览器 light dismiss 立即关闭 | 触摸端「按住拖动高亮后松手选中」退化为 click 选中；鼠标/键盘路径与官方一致（打开后保持打开） |
| 3 | **菜单关闭即卸载**（官方 `keepsMountAfterShow` 保留挂载） | Layer 未支持 keepsMountAfterShow（Layer 已登记裁剪） | 关闭再打开时菜单内容重建；行内本地状态（如"Copied"闪烁）不保留，属罕见用法 |
| 4 | **header/footer 的 `aria-controls` 为悬空 layer id**：官方指向 popover id（React `_R_0H2_`，含 tree hash），L2 的 id 归一化只处理「文档中存在的 id」，无法对齐 | 框架生成 id 的产物（`useLayerId` 只能对齐 `_R_N_` 形态） | SSR 关闭态该引用悬空（官方同样悬空）；打开后引用真实层 id。**该分支不进 parity fixtures**（行为由单测覆盖），本报告登记 |
| 5 | **子菜单 flyout 宿主**：官方为内联 `popover="manual"`（嵌套在根 popover 内），Vue 版为独立 Layer（Teleport 到最近安全宿主） | Layer 呈现形态差异 | 键盘/ARIA/关闭栈一致；DOM 宿主位置不同（SSR 均只输出 `<template>`，不参与 parity） |
| 6 | **子菜单钻入（drill-in）未移植**：`presentation` 交互按 flyout 处理 | `useMenuDrillIn` / `MenuBottomSheet` 未移植 | 手机上的层级导航退化为桌面 flyout |
| 7 | **hover 焦点未按输入模态抑制 focus ring**：官方 `focusForLastInput`（interactionModality）未移植 | 该子系统未移植 | 鼠标 hover 时行可能显示 focus-visible 环（浏览器差异），不影响语义 |
| 8 | **i18n**：已接线。`registerEnglishFallback(DropdownMenu.generated)` + `useComponentTranslator()`；trigger 缺省 label = `t('@astryx.dropdownMenu.label')` = `Menu`（`MoreMenu` 传 `t('@astryx.moreMenu.label')` = `More options`） | 已替换内联英文 | 有 Provider 时本地化；无 Provider 时英文回退（DOM 不变） |
| 9 | **`Indicator` 已接入**：`MenuIndicator.vue` 改为组合 `components/Indicator`（官方 `useIndicator('checkbox'|'radio')`），不再复刻默认 DOM | 已落地（默认 visual 与 `data-*` 归 Indicator 目录） | 指示器 DOM 与官方逐字符一致（子组件 fixtures 全绿）；`defineTheme({indicators})` 的替换能力随注册表接线（主题引擎补齐后生效）。菜单行**不**打 `indicatorScope`（官方同款：行 hover 不染指示器） |
| 10 | **动态值走 CSS 变量**（`menuMaxHeight`、`menuWidth`、`popoverCustomWidth/IntrinsicWidth`） | ADR-4 已批准模式 | parity:css 中 7 个 ⚠️ 均为此类 |
| 11 | 菜单表面背景/阴影由菜单元素自身绘制（官方由 Popover surface 层绘制） | Vue 版无独立 popover 表面 | 视觉等价 |
| 12 | 菜单溢出测量用 `scrollHeight > clientHeight` 一次性测量（官方 `useMenuOverflow` 观察器） | 观察器子集未移植 | `tabindex` 与 touch-action 在内容变化后可能滞后一次渲染 |

## 未覆盖 / 后续

- `DropdownMenuSubMenu` 的 header/footer regions 的 Tab walk 与焦点环细节（结构已对齐，交互测试未覆盖）；
- 子菜单 nesting > 2 层的 hover 竞态（官方 #6893 修复）未单测；
- parity:dom 未覆盖打开态（Layer SSR 不渲染内容，与官方一致，属工具限制）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/DropdownMenu   # 8 files / 41 tests
node scripts/parity/parity-css.mjs DropdownMenu   # keys 72 · ✅ 54 · ⚠️ 18 · ❌ 0 · 占位 14
# 7 个组件单元（含行组件）：fixtures ✅ 47 / ❌ 0
node scripts/parity/parity-dom.mjs DropdownMenu DropdownMenuCheckboxItem \
  DropdownMenuDivider DropdownMenuGroup DropdownMenuItem DropdownMenuRadioGroup DropdownMenuSubMenu
```

---

## RTL（Wave 9）

- 子菜单触发行 caret 对齐官方 `rtlStyles.mirror`
  （`.astryx-dropdown-menu-indicator-icon:is([dir='rtl'] *) { transform: scaleX(-1) }`；
  行圆角的 RTL 物理角落映射原本已对齐）。
- 未移植：bottom-sheet 返回按钮 / `MenuBottomSheetActionList` 的 mirror 点位
  （adaptive/bottom-sheet 呈现未移植），已在 `i18n/rtlWiring.test.ts` allowlist 登记。

## L5 行高口径修复（w11-final，2026-11-25）

菜单族 4 类行在官方源码里的组合并不相同，L5 据此抓到一处「共享主题类作用域越界」：

| 行组件 | 官方 `xstyle` 里的行样式 | 官方 md 行高（label 单行） |
| --- | --- | --- |
| `DropdownMenuItem` | `menuItemStyles.root` + `itemSizeStyles[menuSize]` | 32px（20 + 6×2） |
| `DropdownMenuSubMenu` trigger | `triggerStyles.root` + `triggerSizeStyles[menuSize]` | 32px |
| `DropdownMenuCheckboxItem` | 仅有自身 `styles.root`，**无 size 样式** → Item density=balanced | **40px**（指示器 24 + 8×2） |
| `DropdownMenuRadioItem` | 同 CheckboxItem（无 size 样式） | **40px** |

Vue 侧原先把 `itemSizeStyles` 翻译成挂在四类行共享主题类 `.astryx-dropdown-menu-item`
上的 `.astryx-item.astryx-dropdown-menu-item[data-size='…']` 规则 → Checkbox/Radio 行
被错误压到 padding-block 6px（36px 高）。修法：新增内部修饰类
`astryx-dropdown-menu-item--sized` 只标在官方真正组合 size 样式的两类行上
（`DropdownMenuItem` / `DropdownMenuSubMenu` trigger），size padding 规则要求该修饰类，
保持复合选择器表达覆盖方向（docs/02 §15）；Checkbox/Radio 行回到「Item density 8px +
指示器高度」，视觉与官方一致。

验证：`DropdownMenu` 17/17、`DropdownMenuItem` 12/12、`DropdownMenuSubMenu` 7/7、
`DropdownMenuRadioGroup` 3/3、`DropdownMenuCheckboxItem` 6/6 全部 ✅ 0.000%；
`parity:dom` 42/42 ✅、`parity:css` 0 ❌、`vitest` 40/40 ✅。
（`docs/parity/DropdownMenuItem.md` 的 L5 历史记录写的是旧选择器，选择器已在本次细化，
该文件不在本次写入范围，由 Lead 后续同步。）

## L5 报告口径：n/a 组件改判为 ➖ 跳过（w11-final，2026-11-25）

`Chat` / `Indicator` / `Layer` 没有可比较的官方 React 组件导出（`Layer` 只有 hook+provider、
`Indicator` 是 Vue 侧统一入口、`Chat` 是目录级命名空间），此前 L5 报告把它们显示成
`fixtures: undefined / ❌ 未通过`。现 harness 已把它们记为组件级 `status: 'na'`：
报告判定为 `➖ 跳过（n/a）`、摘要单列 skipped 名单、`report.json` 的
`summary.components.skipped` 与 `.failed` 分开；不影响退出码与阈值。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。