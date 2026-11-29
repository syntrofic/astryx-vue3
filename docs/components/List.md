# List

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Table & List / List · 官方源码 `List`（5726 行）

List container with density, dividers, and header support.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | List items (ListItem components). |
| `density` | `'compact' \| 'balanced' \| 'spacious'` |  | `'balanced'` | Spacing density for items. Under a finger, an interactive row's hit target reaches 44px where its neighbors leave room, with no change to how rows look or lay out. |
| `hasDividers` | `boolean` |  | `false` | Show dividers between items. |
| `animatedLayout` | `AnimatedLayout` |  | `` | The handle from useAnimatedLayout({containerRef}). With it, when rows are inserted, removed or reordered, an inserted row enters, a removed row collapses in place, a row that crosses rows moving the other way rides above them with the surface color behind it, and the rows after a change and the content after the list, up to that container, glide to their new places, all on one shared motion, under every pointer. Under Reduce Motion nothing travels. A row is identified by its itemKey: a row without one changes at once. Without a handle the list changes at once. |
| `reorderable` | `Reorderable` |  | `` | Makes the rows reorderable, with the object createReorderable({onReorder, isReorderable}) makes: each ListItem with an itemKey gets a reorder handle at its end, and each committed move calls onReorder once with the row's key and its index after the move ({key, to}); render the rows in the new order to apply it. A row the object's isReorderable rejects has no handle and keeps its place; one at either end of the list also bounds the others. The object may be made on every render. On a touch screen, a finger held still on a handle for a moment picks up its row (a flick on it still scrolls): the row stays in its place, dimmed, while a copy of it follows the finger and an accent line marks where it would land; the other rows stay still, the page scrolls near the edges, and on release the rows rearrange, gliding to their new places. A mouse drags a handle at once with the same copy and line, and the rows take their places without motion; a drag reports once, at the drop, and a cancelled drag puts everything back at once. In reorder mode the line marks the row's new place after each move. Without a drag, the handle is a toggle: a click, Space or Enter turns on reorder mode for its row (aria-pressed), in which each Up or Down arrow moves the row a place at once and reports it, and Escape or another activation ends the mode, keeping the moves. Each move is announced once it renders, with the row's place and its neighbours ('Milk, position 3 of 5, after Eggs, before Bread'), and a move into a row that keeps its place is refused and announced. While the mode is on, a hint anchored to the handle shows the moves and Done as buttons that do what the keys do, so a row can also be reordered by taps alone. The object's start(key) enters the same mode from your own UI, such as a row's context menu. A disabled row's handle stays focusable but moves nothing. |
| `edge` | `'padded' \| 'flush' \| 'outset' \| 'bleed'` |  | `'padded'` | Where each row's text, dividers, and hover and selection backgrounds sit, relative to the list's edges and the container around it. 'padded' keeps text inside each row's padding, so it starts a little in from a heading above the list and backgrounds have room around it. 'flush' drops the rows' side padding: text starts on the heading's line, and dividers and backgrounds stop at the row's content, with no room beyond it on either side. It works anywhere and suits static rows. 'outset' puts text on the heading's line and reaches dividers and backgrounds a little past it into the container's padding; it suits interactive rows in a container. 'bleed' puts text on the heading's line and reaches dividers and backgrounds to the container's edges, like Table rows in a Card. Rows are square, except that when the list is the first or last child of a rounded Card or Dialog that holds no other Table or bleeding List deeper inside, its first row (when it has no header) or last row takes the container's corner, less the container padding above or below it. A row's first content is what lines up with the heading: its marker, icon, or avatar when it has one, otherwise its label. 'outset' and 'bleed' reach into the padding of the nearest container that shares its padding: a Card, Section, Dialog, or BottomSheet, or a transparent container such as a Layout region with explicit padding or a padded ScrollableArea. Place the List directly in that container's padding: padding that Stack, Center, or your own styles add in between is not counted. Drawers and the automatic padding of LayoutContent and LayoutPanel aren't supported yet. With no such container, including in a Popover, they look like 'padded'. In a container with less padding than the rows' own, text starts a little after the heading's line. A theme's inline padding on `item` replaces the row padding of every value, including the zero padding of flush. |
| `edgeCompensation` | `'inline'` |  | `` | Deprecated: use edge="outset", which this sets. Still works; edge wins when both are set. `astryx upgrade` rewrites existing usage. |
| `header` | `ReactNode` |  | `` | Header content, associated with the list via aria-labelledby. |
| `listStyle` | `'none' \| 'disc' \| 'decimal' \| 'circle'` |  | `'none'` | List marker style. 'decimal' renders an <ol> element instead of <ul>. |
| `start` | `number` |  | `1` | Starting number for ordered lists (listStyle='decimal'). Sets the CSS counter to begin at this value. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`list`、`listitem`、`listbox`、`menu`、`collection`、`items`、`ul`、`navlist`

## Vue 用法

# List / ListItem（列表）

> 官方来源：`@astryxdesign/core@0.7.17` `src/List/`：`List.tsx`（514 行）、`ListItem.tsx`（683 行）、
> `ListContext.tsx`（188 行）、`ListReorderHandle.tsx`（425 行）、`listReorderEngine.tsx`（2616 行）、
> `List.doc.mjs` / `ListItem.doc.mjs`。
> ListItem 组合 `src/Item/Item.tsx`（1156 行，已移植）：行布局 / 交互 / 隐形 button/anchor 全部复用
> `Item`，ListItem 只保留 List 行语义（marker、编号共享列、分隔线、边缘、重排）。

垂直列表：`<ul>/<ol>` + 语义 `role="list"`、密度/分隔线/边缘处理、marker（disc/circle/square/decimal/lower-alpha/lower-roman）、
可选 header（aria-labelledby 关联）、交互行隐形 button/anchor、选中态 ARIA、可选重排 handle。

## 文件

| 文件 | 内容 |
| --- | --- |
| `List.vue` | 容器：`ul`/`ol`、header 包裹、context provide、counter 动态变量、边缘/圆角补偿 |
| `ListItem.vue` | 行：`<Item as="li">` 组合（官方结构）+ marker 构造 + Item 接缝注入 + List 行样式 |
| `List.types.ts` / `ListItem.types.ts` | 与官方 props 逐条对齐（含 swipe 类型占位） |
| `ListContext.ts` | density/hasDividers/edge/listStyle 的 InjectionKey |
| `List.fixtures.ts` / `ListItem.fixtures.ts` | parity:dom 输入（22 + 18 条） |
| `List.test.ts` / `ListItem.test.ts` | 12 + 17 用例（SSR / 上下文 / marker 接缝 / 交互 / ARIA / ref） |

> `item.css`（原 Item.tsx 布局子集，232 行）已删除：布局样式改由 `Item.vue` 的 `<style>` 提供，
> 不再有第二份 `.astryx-item*` 声明。

## ListItem = Item 组合（官方结构）

```
ListItem(props)
└─ provide ItemListRowContext(true)            // List 行标记（链接行表面点击代理）
   ├─ provide ItemMarkerColumnsContext(marker) // 仅编号行：marker/content 两格 subgrid
   ├─ provide ItemTrailingContext(null)        // 重排 handle 未移植，保持官方 null 形状
   ├─ provide ItemLabelNeededContext(false)
   └─ <Item as="li" … marker/startContent/label/description/endContent
             onClick/interactiveEl/href/target/rel/isDisabled/isSelected/align/density
             class={astryx-list-item + List 行修饰类} data-astryx-item-key
             xstyle swipe(透传)>
```

- 接缝来自 `../Item` 的 `@internal` 导出（官方 `src/Item/*Context.tsx` 的等价物，见 Item README）。
- 插槽名仍是对外契约：`#label` / `#description` / `#start` / `#end`；内部映射到 Item 的
  `#label` / `#description` / `#startContent` / `#endContent`（内容优先于同名 prop）。
- List 行修饰类：`astryx-list-item`、`--dividers`、`--edge-flush|outset|bleed`、
  `--number-columns`、`--counter`（均为 parity 归一化忽略的内部类）。

## API 映射

| 官方 | Vue 版 |
| --- | --- |
| `children: ReactNode` | 默认插槽 |
| `header: ReactNode` | `header` prop（字符串）或 `#header` 插槽 |
| `density` / `hasDividers` / `edge` / `edgeCompensation` / `listStyle` / `start` | 同名同默认值 |
| `animatedLayout` / `reorderable` | 接受（类型 `unknown`），行为未移植（见下） |
| `className` / `style` / 原生事件 / `data-*` | attrs 透传（`class` 经 `cx` 合并进根元素） |
| `xstyle` | 普通 CSS 对象合并（透传给 Item） |
| `ref` | `defineExpose({el})`（转发 Item 的 `el`） |
| ListItem `label`/`description`/`startContent`/`endContent`（ReactNode） | 同名 prop（string/VNode）+ `#label`/`#description`/`#start`/`#end` 插槽（插槽优先） |
| ListItem `onClick` | prop `onClick(event)`（提供即交互行，Item 渲染隐形 button） |
| ListItem `interactiveRef` | `interactiveEl?: HTMLElement \| null`（Vue 无 ref 对象入参惯例） |
| ListItem `href`/`target`/`rel`/`isDisabled`/`isSelected`/`itemKey`/`align` | 同名同义（`target` 对外宽松 string，内部收窄为 `'_blank' \| '_self'` 交给 Item） |
| ListItem `swipe`/`swipeActions`/`swipeBehavior` | 透传 Item；`swipe` 经 `swipeWithItemKey(swipe, itemKey)` 带上行 key（官方 L467-L473），面板/手势已接线 |

## DOM / ARIA 契约

- 列表：`<ul|ol class="astryx-list" role="list" data-density data-list-style>`；
  有 header 时外层 `<div>` 包裹（`header id` → `aria-labelledby`）；`edge="bleed"` 无 header 时列表带
  `data-container-corner`（有 header 时由包裹元素带）。
- `listStyle="decimal"` 渲染 `<ol>`；`start != null && start !== 1` 才输出 `start` 属性并写
  「类 + 内联 `--astryx-list-counter`」动态 counter-reset（ADR-4）。
- 行：`<li class="astryx-item astryx-list-item" data-density data-align [data-selected] [data-disabled]
  [data-astryx-item-key] [aria-current|aria-selected] [aria-disabled]>`；
  交互行 = 隐形 `<button type="button">` / `<a href>`（带 `data-astryx-focus-owner`），
  行根带 `data-astryx-pressable`；`href` 禁用时 anchor 改 `role="link" tabindex="0"` 无 href。
- 选中：`role` 允许 `aria-selected` 的角色（option/tab/row/…）写 `aria-selected`，否则回退 `aria-current="true"`。
- 编号行：marker VNode 的身份同时交给 `Item`（`ItemMarkerColumnsContext`），Item 把 marker + 内容
  包进 `astryx-item__marker-content`（`data-astryx-focus-owner="group"`）供 List 的 subgrid 两格。
- 键盘：行内 native button/anchor 自身 Tab 语义；无 roving（与官方一致）。

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **Item 复用已完成** | ListItem 已改为官方结构 `<Item as="li">` + 上下文接缝；行布局/交互 overlay/焦点环/截断/隐形 button/anchor 由 Item 提供。原 `item.css`（232 行 Item 布局子集）删除。 |
| **reorderable 未移植** | 拖拽/键盘重排/播报/handle/hint 全部未实现；仅接受 prop。`ItemTrailingContext` / `ItemLabelNeededContext` 按官方渲染树提供 `null`/`false`，handle 与 ListReorderHandle 样式（`astryx-list-item__reorder-handle*`）已按官方转写（当前不可达）。 |
| **animatedLayout 未移植** | 仅保留 isolation 样式分支。 |
| **内部 ListMarkerScope / ListEdgeScope / ListStaticContext 未移植** | 供 Markdown 等使用；对应 CSS 声明已转写（不可达）。`ctx.task` 的 checkbox marker 与 `hasMarkerGutter` 同理（`astryx-list-item__task-marker` / `--gutter` 规则保留）。 |
| **布局动画** | `travelling` / `keepPresentation` / `raisedSwipeRow` 已移植（`useListLayoutMotion` = 官方 `listLayoutUpdates.ts` 逐函数移植：僵尸行退场、退场画面保留、swipe 位移结算、进入/FLIP/交叉上浮；两条有界偏差见 `docs/parity/List.md`「重排与动画接线」）。 |
| **Swipe** | 已接线（ListItem `swipeWithItemKey` + Item attach/层）；输入层复用 `composables/gestures` 的 `createPan`（含触控板连续滚动），settle 动画曲线为最小等价，见 `docs/parity/Swipe.md`。 |
| 列表边缘补偿 | 依赖容器发布 `--container-padding-*` / `--container-corner-*`；Card/Section 已移植，Layout 容器完备后自动生效。 |
| `overflow-inline` | spec 抽取为逻辑属性，实际浏览器行为由 `overflow-x: clip` 承担（两者都写）。 |

## 示例

```vue
<List has-divider header="Notifications" density="compact">
  <ListItem label="Mentions" description="All mentions" href="/mentions" />
  <ListItem label="Tasks" is-selected @click="openTasks" />
</List>

<List list-style="decimal" :start="3">
  <ListItem label="Third step" />
  <ListItem label="Fourth step" />
</List>
```

## 验收

```
vitest: List 33 + ListItem 18 用例 ✅（51 passed，含布局更新/keepPresentation 回归）
parity:css List ✅（keys 38 · ✅32 · ⚠️6：content 引号/动态 counter，见 docs/parity/List.md）
parity:dom List ✅22 / ListItem ✅18（40 fixtures，0 ❌）
```

## 一致性

# List / ListItem 一致性报告

- 官方来源：`src/List/List.tsx`（514 行）、`ListItem.tsx`（683 行）、`ListContext.tsx`、`ListReorderHandle.tsx`、
  `listReorderEngine.tsx`、`src/Item/Item.tsx`（1156 行，已移植）+ `List.doc.mjs` / `ListItem.doc.mjs`
- Vue 实现：`packages/core/src/components/List/`
- 结论：DOM ✅ / 样式 ✅（6 ⚠️ 见下）/ 行为 ✅（List/ListItem 主分支）；重排与动画子系统未覆盖

## 技术债清理：ListItem 改为组合 Item（本轮）

官方 ListItem 是 `Item` 的直接组合消费者（`<Item as="li">` + 4 个 Item 接缝上下文）。本轮把 Vue 版
内联复刻的行布局替换为该官方结构，对外 props / slots / DOM 不变：

| 项 | 改造前 | 改造后 |
| --- | --- | --- |
| ListItem 根 | 自建 `<li>` + 内联 `renderCenter/renderInner`（隐形 button/anchor、点击/指针委托、aria、根属性全部手写） | `<Item as="li">`：行布局 / 交互 / ARIA / 根 `data-*` 由 Item 计算 |
| Item 布局样式 | `List/item.css`（232 行 Item.tsx 布局子集：根 flex、density、start/label/description/end、overlay、焦点环） | 删除；由 `Item.vue` 的 `<style>` 提供（唯一一份 `.astryx-item*` 声明） |
| Item 接缝 | 无（构造 marker 后直接拼进自建结构） | `provideItemListRow(true)` / `provideItemMarkerColumns(marker)` / `provideItemTrailing(null)` / `provideItemLabelNeeded(false)`（官方 L660-L677 的渲染树形状） |
| marker 渲染 | ListItem 自建 VNode 后自行排布 | ListItem 仍构造 marker VNode；交给 Item 渲染，并以身份匹配 `ItemMarkerColumnsContext` 得到 `marker + content` 两格（`astryx-item__marker-content`） |
| `href` 行表面点击 | ListItem 自己的 `handleRootClick` | Item 的 `ItemListRowContext` 链接行逻辑（命中带 / 粗指针代理到行 anchor） |
| 交互行根属性 | 手写 `data-astryx-pressable` 等 | Item 计算（`data-astryx-pressable` / delegate 的 `data-pressable-container`） |

删除的重复代码量：`item.css` −232 行；`ListItem.vue` 脚本+模板 438 → 233 行（−205 行），
文件总计 954 → 518 行（−436 行重复实现）；`index.ts` 去掉 `import './item.css'`（−3 行）。
ListItem 的 `<style>`（284 行）保持为官方 `ListItem.tsx` 的 `stylex.create` 声明集合（marker / 编号列 /
分隔线 / 边缘 / 重排 handle），未移入 Item。

## parity 数字（改造前 → 改造后）

| 命令 | 改造前 | 改造后 |
| --- | --- | --- |
| `parity:dom List ListItem` | fixtures ✅ 40 / ❌ 0 · 组件 2/2 | fixtures ✅ 40 / ❌ 0 · 组件 2/2 |
| `parity:css List` | keys 38 · ✅ 32 · ⚠️ 6 · ❌ 0 · 多余属性 0 | keys 38 · ✅ 32 · ⚠️ 6 · ❌ 0 · 多余属性 0 |
| `vitest run List` | 2 files / 23 tests ✅ | 2 files / 29 tests ✅（新增 marker 接缝重渲染 / listStyle 切换 / 插槽映射 / xstyle / ref 用例） |
| `audit-contract` | List ✅ | List ✅ |
| `vue-tsc`（List 范围） | 0 error | 0 error（包内其它组件的既有错误不计） |

parity:dom 40 条 fixture 的归一化 DOM（tag / 稳定 class / data-* / aria / id 关系）逐节点一致，
证明「组合 Item」与改造前的手写结构在官方 parity 口径下等价。

## 覆盖

fixtures List 22 条、ListItem 18 条；density(3) × dividers(2) × edge(4) × edgeCompensation × header ×
listStyle(4) × start；ListItem label/description/start/end/align(3)/selected/disabled/href(+target/rel/disabled)/
itemKey/class/id。新增单测：ListItem 重渲染后编号共享列仍为两格（marker 身份接缝）、`listStyle` 切换（decimal → disc）
后接缝随之切换、SSR 命名插槽映射、xstyle/style 合并、`el` ref 转发、delegation 的 `data-pressable-container`。

## 已登记偏差（parity:css 的 6 ⚠️，均为归一化不可比，非实现差异）

- `content` 值 ⚠️：CSS `content: counter(...) "."` 与 `content: ""` 在 parity:css 归一化后与官方 spec
  （去引号形式）文本不同；涉及 `decimal` / `lowerAlpha` / `lowerRoman` / `handle` / `listStyles.list`。
- `counterStart` ⚠️：官方 StyleX 动态 `counter-reset: astryx-list {{value}}` → Vue「类 + 内联
  `--astryx-list-counter`」变量（ADR-4 已批准模式）。
- `overflow-inline`：spec 抽取为逻辑属性，实际行为由 `overflow-x: clip` 承担（两者都写）。

## 未覆盖 / 遗留

- `reorderable`（拖拽 / 键盘重排 / handle / hint / 播报）、`animatedLayout`、`ListStaticContext` /
  `ListMarkerScope` / `ListEdgeScope`（Markdown 内部 API）未移植；对应官方 CSS 声明已转写（当前不可达）。
  ListItem 已提供官方形状的 `ItemTrailingContext` / `ItemLabelNeededContext` 占位，handle 落地后在此接。
- `ListMarkerScope` 的 task marker（CheckboxInput）与 `hasMarkerGutter` 未移植（`ctx.task` 不在
  `ListContext` 公开子集内）；`astryx-list-item__task-marker` / `--gutter` 规则保留。
- ListItem 的触摸命中带已接线（`useHitAreaWatch` + `astryx-list-item--hit-area::after`，
  见 `docs/parity/composables.md` §5）；布局动画（travelling / keepPresentation）已移植，
  见 `docs/parity/List.md`「重排与动画接线」。
- Swipe：`List` 的 `overflow-inline: clip`（官方「行滑出时裁剪」）已存在；`ListItem` 的
  `swipe` 经 `swipeWithItemKey(swipe, itemKey)` 交给 `Item`，面板与手势已接线（手势/动画曲线
  为最小等价，见 `docs/parity/Swipe.md`）。`travellingStyles.raisedSwipeRow`（触摸下抬起
  正在滑动的行）的 z-index 规则在 `Item/pressLayer.css`，随 travelling 标记生效。
- 官方 `Item` 的 `layout="inline"` / `labelLines` / `interactiveRef` 完整委托语义（Vue 用 `interactiveEl`）
  未在 ListItem 对外暴露（ListItem 的 props 面不变）。
- 依赖 Item 的其它消费方（CheckboxList / RadioList / DropdownMenu / Selector）尚未改为复用 Item；
  它们的内联行布局视觉在整包加载时改由 `Item.vue` 的 `.astryx-item` 声明提供（原 `List/item.css`
  的子路径导入场景本就不可达），后续按 Item README「复用清单」逐个迁移。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。