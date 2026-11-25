# Tab List

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Navigation / Tabs · 官方源码 `TabList`（1861 行）

Tab strip that provides TabListContext (value, onChange, size) to Tab and TabMenu children; a nav landmark, or the WAI-ARIA tabs pattern where role="tablist" asks for it.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | ✅ | `` | The currently selected tab value. |
| `onChange` | `(value: string) => void` | ✅ | `` | Callback fired when a tab is selected. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant applied to all child tabs. |
| `layout` | `'hug' \| 'fill'` |  | `'hug'` | Layout mode for tab sizing. 'hug': each tab hugs its content width. 'fill': tabs stretch equally to fill the container width. |
| `hasDivider` | `boolean` |  | `false` | Whether to show a bottom border divider under the tab list. |
| `isFullBleed` | `boolean` |  | `false` | Makes the tab strip escape its parent's container padding, extending to the container's content edges (cancels the nearest padded Layout container's --container-padding-* custom properties with negative margins). The inner strip pads back by the portion of the container inset that is not already supplied by the first or last tab stop, keeping edge labels aligned while a hasDivider underline spans the full content width. Matches Divider's isFullBleed: inline (start/end) edges only; block-edge docking stays with the surrounding layout. |
| `role` | `AriaRole` |  | `` | ARIA role for the strip. 'tablist' asks for the WAI-ARIA tabs pattern: role="tablist" / role="tab" and aria-selected, with each tab pointing at the panel it controls via its panelId; only tabs may live in a tablist strip, and an href on a tab is ignored there. Left unset, the strip is a nav landmark marking the current tab with aria-current. Any other value is passed through to the element unchanged. |
| `overflow` | `'auto' \| 'scroll' \| 'visible'` |  | `'auto'` | What happens when the tabs are wider than the strip. 'auto' lets the component choose, which today always scrolls. 'scroll' scrolls the tabs horizontally, with edge fades and arrow affordances for pointers that can hover. 'visible' turns overflow handling off and lets the tabs spill out of the strip. The selected tab is always scrolled back into view. |
| `children` | `ReactNode` | ✅ | `` | Tab and TabMenu items to render inside the strip. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`tabs`、`tabbar`、`tabstrip`、`navigation`、`tabpanel`、`tabgroup`、`segmented`、`navtabs`、`tab`

## Vue 用法

# TabList / Tab / TabMenu（标签页）

> 官方来源：`@astryxdesign/core@0.7.17` `src/TabList/`：`TabList.tsx`（775 行）、`Tab.tsx`（492 行）、
> `TabMenu.tsx`（487 行）、`TabListContext.ts`（71 行）、`tab.markers.stylex.ts`、
> `TabList.doc.mjs` / `Tab.doc.mjs` / `TabMenu.doc.mjs`。
> 依赖的 `usePopoverInternal` / `useMenuPress` / `useMenuOverflow` / `useScrollOverflow` 未移植（`DropdownMenu` 组件本身已移植，TabMenu 尚未接线）。

标签条：默认 `<nav>` + `aria-current` 导航模式；`role="tablist"` 切换 WAI-ARIA tabs 模式
（`role="tab"` + `aria-selected` + `aria-controls` + panel 关联）。roving tabindex、方向键/Home/End、
溢出滚动按钮、可折叠/滚动 indicator、可选溢出菜单触发器。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TabList.vue` | 容器：nav/div 包裹 + strip、context、roving tabindex、溢出滚动按钮、lens/fade CSS |
| `Tab.vue` | tab：button/anchor、tabs/nav ARIA、hover 层 / icon / label(sizer) / endContent / indicator |
| `TabMenu.vue` | 溢出菜单触发器（关闭态）+ Popover context 哨兵 |
| `TabListContext.ts` | value/onChange/size/layout/pattern |
| `useListFocus.ts` | 官方 hook 目录内按需移植（TEMP-PENDING 迁移 composables） |
| `tab-extra.css` | focusOutline / touchHitArea 共享声明 |
| `TabList.fixtures.ts` | parity:dom 输入 13 条（容器；Tab/TabMenu 在容器外 throw，无法独立 fixture） |
| `TabList.test.ts` | 13 用例（含 Tab/TabMenu 组合） |

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| 默认 `<nav aria-label="Tabs">`（i18n english fallback），当前项 `aria-current="true"` | ✅ |
| `role="tablist"`：外层 `<div>`，strip `role="tablist"` + aria-label/labelledby | ✅ |
| tab：`role="tab"`、`aria-selected="true|false"`、`aria-controls=panelId`（或调用方 aria-controls） | ✅ |
| tabs 模式忽略 href（始终 button）；nav 模式 href → `<a>` | ✅ |
| roving tabindex：选中 0 / 其余 -1；方向键（tabs 仅左右，nav 四向）、Home/End、wrap、跳过 disabled | ✅ |
| `data-tab-value` / `data-tab-menu` / `data-astryx-edge-comp` / `data-astryx-pressable` | ✅ |
| TabMenu 关闭态：`aria-haspopup="menu"`、`aria-expanded="false"`、`aria-controls`、`tabindex`（有选中 option 时 0） | ✅ |
| 溢出：strip 滚动 + 两侧滚动按钮（hover 指针可见、aria-hidden、tabindex=-1） | 最小实现（scroll 事件 + ResizeObserver） |
| 选中项滚入可见区 | 最小实现（onMounted/scroll 检测；未移植 revealStop 的 scrollPadding 计算） |

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **TabMenu 下拉未移植** | `usePopoverInternal` + 菜单导航（menuitemradio）+ useMenuPress + useMenuOverflow 未实现：点击不展开。保留 Popover 关闭态 `<template>` 哨兵，DOM 与官方关闭态一致。 |
| **useKeyboardHint 未移植** | 键盘提示浮层缺失；保留 `<template>` 哨兵。 |
| **useSize 未移植** | size 缺省 'md'。 |
| **useScrollOverflow 未移植** | 本地最小溢出检测；fade/mask 与滚动按钮 CSS 已按官方转写。 |
| `useListFocus` 目录内副本 | TEMP-PENDING 迁移到 composables。 |
| 焦点事件 | onFocus/onBlur（React 冒泡）→ `focusin/focusout`。 |

## 示例

```vue
<TabList v-model:value="tab" role="tablist" aria-label="Sections">
  <Tab value="home" label="Home" panel-id="panel-home" />
  <Tab value="settings" label="Settings" panel-id="panel-settings" />
  <TabMenu label="More" :options="[{value:'logs', label:'Logs'}]" />
</TabList>
```

## 验收

```
vitest: 13 用例 ✅
parity:css TabList ✅（keys 61 · ✅61 · ❌0）
parity:dom TabList ✅13/13；Tab / TabMenu n/a（容器外 throw）；另用「官方 React SSR vs 本实现 Vue SSR」脚本逐节点对照 nav/tabs/href/label-hidden/disabled/TabMenu 关闭态：全部一致（仅 useId 值不同，harness 会归一化）
```

## 一致性

# TabList / Tab / TabMenu 一致性报告

- 官方来源：`src/TabList/TabList.tsx`（775 行）、`Tab.tsx`（492 行）、`TabMenu.tsx`（487 行）、
  `TabListContext.ts`、`tab.markers.stylex.ts` + 三份 doc.mjs
- Vue 实现：`packages/core/src/components/TabList/`
- 结论：DOM ✅ / 样式 ✅（61/61 全 ✅）/ 行为 ✅（roving tabindex、ARIA tabs/nav 双模式、选择）；TabMenu 下拉关闭态 ✅、展开态未覆盖
- 覆盖：fixtures 13 条（默认 nav、role=tablist、size×3、layout×2、hasDivider、isFullBleed、overflow×2、aria-labelledby、custom-role、class）；
  Tab/TabMenu 由单测 + 手工 SSR 对照（nav/tabs/href/label-hidden/disabled/TabMenu 关闭/选中 option）
- 已登记偏差：
  - Tab/TabMenu 无独立 parity:dom（官方在 TabList 外 throw，harness 无法提供上下文）；容器 fixtures 用原生按钮占位。
  - `useListFocus` 目录内副本（G15 代码复用债；行为与官方等价）
  - overflow 检测为最小实现（scroll 事件 + ResizeObserver）。
- 未覆盖/后续：
  - TabMenu 下拉菜单本体（Popover 展开、menuitemradio 列表、useMenuPress/useMenuOverflow/键盘导航）未移植；保留关闭态
    `<template>` 哨兵使 SSR DOM 与官方一致。
  - `useKeyboardHint`、`useSize`(SizeContext)、`useScrollOverflow` 共享原语、revealStop 的 scrollPadding 计算未移植。
  - 官方 `withholdCallerHandlers`（禁用时只保留 focus/blur）简化实现。

---

## RTL（Wave 9）

- 左右滚动按钮的 chevron 对齐官方 `rtlStyles.mirror`：Icon 增加
  `astryx-tab-scroll-button__icon-mirror` 类 + `:is([dir='rtl'] *) { transform: scaleX(-1) }`
  （边缘 fade 的 RTL 渐变方向原本已对齐）。
- `scrollByPage` 的滚动方向按 DOM 计算方向取符号（既有实现，`dir=rtl` 下左右互换）；
  审计测试守护 mirror 接线。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。