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
   ├─ provide ItemTrailingContext(handle)      // 重排 handle，无 end slot 时直接追加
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
| `animatedLayout` / `reorderable` | `useAnimatedLayout` 和 `createReorderable` 的句柄 |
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

## 重排与布局动画

`createReorderable({onReorder, isReorderable})` 提供 List 的重排句柄。可重排行提供 `itemKey`。应用在 `onReorder({key, to})` 中更新列表顺序。句柄的 `start(key)` 从菜单等组件进入重排模式，方向键或浮层按钮移动一格，Escape 或 Done 退出。鼠标拖拽与触摸停留使用同一落点模型。

`animatedLayout` 开启带键行的进入、退出和位置变化动画。Markdown 可通过 Layer-scoped 的 `ListStaticContext`、`ListMarkerScope` 和 `ListEdgeScope` 控制静态列表、标记及边缘。

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **Item 复用已完成** | ListItem 已改为官方结构 `<Item as="li">` + 上下文接缝；行布局/交互 overlay/焦点环/截断/隐形 button/anchor 由 Item 提供。原 `item.css`（232 行 Item 布局子集）删除。 |
| **布局动画** | `travelling` / `keepPresentation` / `raisedSwipeRow` 未移植（Item 侧同）。 |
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
vitest: List 12 + ListItem 17 用例 ✅（29 passed）
parity:css List ✅（keys 38 · ✅32 · ⚠️6：content 引号/动态 counter，见 docs/parity/List.md）
parity:dom List ✅22 / ListItem ✅18（40 fixtures，0 ❌）
```
