# TabList / Tab / TabMenu（标签页）

> 官方来源：`@astryxdesign/core@0.7.17` `src/TabList/`：`TabList.tsx`（775 行）、`Tab.tsx`（492 行）、
> `TabMenu.tsx`（487 行）、`TabListContext.ts`（71 行）、`tab.markers.stylex.ts`、
> `TabList.doc.mjs` / `Tab.doc.mjs` / `TabMenu.doc.mjs`。
> TabMenu 通过锚定浮层呈现单选菜单，选择项更新 TabList 的值。

标签条：默认 `<nav>` + `aria-current` 导航模式；`role="tablist"` 切换 WAI-ARIA tabs 模式
（`role="tab"` + `aria-selected` + `aria-controls` + panel 关联）。roving tabindex、方向键/Home/End、
溢出滚动按钮、可折叠/滚动 indicator、可选溢出菜单触发器。

新版 `edge` 支持 `padded`（默认）、`bleed`、`outset`、`outsetStart`、`outsetEnd`。与旧 `isFullBleed` 同时传入时优先使用 `edge`。`fill` 布局忽略 outset。自定义键盘停靠点可使用 `data-tab-value`，其内边距由调用方决定。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TabList.vue` | 容器：nav/div 包裹 + strip、context、roving tabindex、溢出滚动按钮、lens/fade CSS |
| `Tab.vue` | tab：button/anchor、tabs/nav ARIA、hover 层 / icon / label(sizer) / endContent / indicator |
| `TabMenu.vue` | 溢出菜单触发器、Popover 表面和单选菜单交互 |
| `TabListContext.ts` | value/onChange/size/layout/pattern |
| `../../composables/useListFocus.ts` | TabList、TabMenu 与其他复合组件共享的列表键盘导航 |
| `tab-extra.css` | focusOutline / touchHitArea 共享声明 |
| `TabList.fixtures.ts` | parity:dom 输入 13 条（容器；Tab/TabMenu 在容器外 throw，无法独立 fixture） |
| `TabList.test.ts` | 13 用例（含 Tab/TabMenu 组合） |

## 键盘 / ARIA 对照

| 官方行为 | Vue 版 |
| --- | --- |
| 默认 `<nav aria-label="Tabs">`（i18n english fallback），当前项 `aria-current="true"` | ✅ |
| `role="tablist"`：外层 `<div>`，strip `role="tablist"` + aria-label/labelledby | ✅ |
| tab：`role="tab"`、`aria-selected="true|false"`、`aria-controls=panelId`（或调用方 aria-controls） | ✅ |
| tabs 模式忽略 href；nav 模式使用 `as` / LinkProvider / anchor | ✅ |
| roving tabindex：选中 0 / 其余 -1；方向键（tabs 仅左右，nav 四向）、Home/End、wrap、跳过 disabled | ✅ |
| `data-tab-value` / `data-tab-menu` / `data-astryx-edge-comp` / `data-astryx-pressable` | ✅ |
| TabMenu 关闭态：`aria-haspopup="menu"`、`aria-expanded="false"`、`aria-controls`、`tabindex`（有选中 option 时 0） | ✅ |
| 溢出：strip 滚动 + 两侧滚动按钮（hover 指针可见、aria-hidden、tabindex=-1） | 共享溢出观测、RTL 滚轴与 CSS 渐隐 |
| 选中或聚焦项滚入可视区 | 依据两侧 scroll padding 修正实际几何 |

## 浏览器待核对

原生 Tab 离开菜单的焦点顺序、RTL 边缘以及滚动条出现时的触摸行为。

## 示例

```vue
<TabList v-model:value="tab" role="tablist" aria-label="Sections">
  <Tab value="home" label="Home" panel-id="panel-home" />
  <Tab value="settings" label="Settings" panel-id="panel-settings" />
  <TabMenu label="More" :options="[{value:'logs', label:'Logs'}]" />
</TabList>
```

## 历史验收

```
vitest: 13 用例 ✅
parity:css TabList ✅（keys 61 · ✅61 · ❌0）
parity:dom TabList ✅13/13；Tab / TabMenu n/a（容器外 throw）；另用「官方 React SSR vs 本实现 Vue SSR」脚本逐节点对照 nav/tabs/href/label-hidden/disabled/TabMenu 关闭态：全部一致（仅 useId 值不同，harness 会归一化）
```
