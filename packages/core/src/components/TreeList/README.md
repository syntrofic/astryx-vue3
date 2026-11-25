# TreeList（树列表）

> 官方来源：`@astryxdesign/core@0.7.17` `src/TreeList/`：`TreeList.tsx`（769 行）、
> `TreeListItem.tsx`（806 行）、`TreeListBranches.tsx`（166 行）、`TreeListTypes.ts`（75 行）、
> `index.ts`（32 行，合计 1848 行）+ `TreeList.doc.mjs`。
> 依赖的 `src/hooks/useTreeFocus.ts`（674 行）、`src/utils/typeaheadMatch.ts`（161 行）等
> 共享模块按官方源码移植到本组件目录（写入范围限制，见各文件头注释）。

数据驱动的层级列表：`items` 递归配置、展开/收起（数据 `isExpanded` 为种子 + 用户覆盖）、
层级连接线、`role="tree"` / `treeitem` / `group`、roving tabindex 与 WAI-ARIA 树键盘模型、
可交互行（隐形 `<button>` / `<a>` / 纯文本）、density × variant 两个正交视觉维度。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TreeList.vue` | 容器 SFC：根 div（`astryx-tree-list` + data-density/data-variant）、header、`ul[role=tree]`、展开状态、焦点回退、根 keydown 代理；**样式集中在本文件 `<style>`**（TreeList + TreeListBranches + TreeListItem 全部官方 `stylex.create` 声明） |
| `TreeListItem.ts` | 行 render 函数（官方 TreeListItem.tsx 1:1）：li 语义属性、连接线槽、内容 wrapper（内联 `--_tree-indent`）、label/description/start/end、隐形 button/anchor、chevron（button / 非交互 span；glyph 由 `components/Indicator` 的 `type="arrow"` 渲染） |
| `TreeListBranches.ts` | 连接线 render 函数：每个祖先层级一列 + 当前项自己的列（内联 `inset-inline-start`） |
| `useTreeFocus.ts` | `@syntrofic/core/hooks` 中的树键盘导航与泛型 `treeRef`。内部入口另提供 `takeTabStop` 给 TreeList 的折叠焦点回退。 |
| `typeaheadMatch.ts` | 官方 `utils/typeaheadMatch.ts` 逐条移植（fold/next buffer/前缀匹配/shortcut chord） |
| `treeListUtils.ts` | `isRenderable` / `collectExpandedKeys` / `findInitialTabbableId` / `isRtlElement`（官方分散在 utils/hooks，逐条内联并注释来源） |
| `treeList.css` | 官方**共享模块**样式：`focusOutline` 的 `--_focus-outline*` 发布、`interactionOverlay` 的 hover/按压 overlay、press 释放动画（不在 TreeList spec 内，避免 L3 假「多余属性」；同 `List/item.css`、`ClickableCard/pressOverlay.css` 做法） |
| `TreeList.types.ts` | 官方 props/类型逐条对齐（+ Vue 内容类型 `TreeListContent`） |
| `TreeList.fixtures.ts` | parity:dom 输入（21 条） |
| `TreeList.test.ts` | 26 用例（SSR/aria/连接线 + 键盘/roving/展开收起/focus 回退/禁用/typeahead） |

## API 映射（React → Vue）

| 官方 | Vue 版 |
| --- | --- |
| `items: TreeListItemData[]` | 同名必填 prop（数据驱动；不是 children） |
| `density`（默认 `balanced`）/ `variant`（默认 `lineGuides`） | 同名同默认值；`themeProps('tree-list', {density, variant})` → `data-density` / `data-variant`（默认值也输出） |
| `header: ReactNode` | `header` prop（string/VNode）+ `#header` 插槽（插槽优先）；header 存在时 `ul[aria-labelledby=headerId]`，否则用 `aria-label` / `aria-labelledby` |
| `animatedLayout?: AnimatedLayout` | 接受但不读取（布局动画未移植，见 TEMP-PENDING） |
| `className` / `style` / 原生属性（`data-testid`、`id`、`aria-*`） | attrs 透传（根 div；`aria-label`/`aria-labelledby` 落到 `ul`）；`className`/`style` prop 为 React 迁移别名 |
| `xstyle: StyleXStyles` | 普通 CSS 对象/数组，合并进根元素内联样式（ADR-5） |
| `ref`（HTMLDivElement） | `defineExpose({el})`（根元素） |
| `onKeyDown` | prop 或模板 `@keydown`：先于树的键盘模型运行，`preventDefault()` 可拦截 |
| `TreeListItemData.label/description/startContent/endContent`（ReactNode） | 同名数据字段（字符串/VNode；渲染为行内容） |
| `TreeListItemData.onClick` | 同名（MouseEvent → 行内隐形 `<button>`） |
| `TreeListItemData.href/target` | 同名（行内隐形 `<a>`；不安全协议按官方 SafeLink 规则丢弃 href） |
| `TreeListItemData.isDisabled/isSelected/isExpanded` | 同名同义（`isExpanded` 是初始种子；用户交互写覆盖表） |
| `TreeListItemData.className/style/xstyle` | 同名（应用到行 contentWrapper；`className` 最后合并） |

## DOM / ARIA 契约

- 根：`<div class="astryx-tree-list" data-density data-variant>`；header：`<div id class="astryx-tree-list__header">`；
  树：`<ul role="tree" aria-label|aria-labelledby class="astryx-tree-list__list">`。
- 行：`<li role="treeitem" aria-labelledby aria-describedby? aria-expanded?(仅父项) aria-selected? aria-disabled?
  aria-level aria-posinset aria-setsize tabindex data-tree-id data-tree-level data-tree-disabled?>`；
  roving tabindex 恰好一个可见且启用的行 `tabindex="0"`（种子 = 选中项 → 首个启用项 → 首项）。
- 行结构：`li > div.row > [div.branches > 连接线列] + div.astryx-tree-list-item(data-density/data-selected/data-disabled, 内联 --_tree-indent) > div.indent > [chevron?][start?][隐形 button|anchor|span][end?]`；
  展开父项另有 `ul[role="group"]`。
- chevron：`<button type="button" aria-expanded aria-label="Toggle children" data-tree-toggle tabindex="-1">`（`astryx-tree-list-chevron` + `data-state="expanded|collapsed"`）；禁用时 `aria-disabled`、可聚焦但惰性；无 onToggle 时才渲染非交互 `<span>`。glyph 由 `components/Indicator`（`type="arrow"`）或主题 `useThemeIndicator('tree-disclosure')` 提供，旋转/钉盒仍是 TreeList 自己的样式声明。
- label：`.astryx-tree-list-item-label` + `data-selected`（选中时）；description 通过 `aria-describedby` 关联；行名只取 label（`aria-labelledby`），不含 chevron/start/description。
- 连接线：`div.astryx-tree-list__branch`（内联 `inset-inline-start: calc(calc(...) + N * var(--tree-list-indent))`）+ `div.astryx-tree-list-guide`（主题目标类；`--full` / `--last` 内部修饰）。
- 主题变量：`--tree-list-indent`（默认 `--spacing-4`）、`--tree-list-row-gap`（默认 `--spacing-0-5`）公开在根；`--_tree-indent` / `--_tree-focus-z` 私有。

## 行为

- 展开状态：`items[].isExpanded` 计算 `expandedKeysFromProps`；用户切换写覆盖 Map；两者合成 `expandedIds`
  （官方同款语义：数据是初始/受控面，覆盖表是非受控交互层）。收起父项时焦点在子树内 → 焦点回退到该行并接管 Tab stop。
- 键盘（`useTreeFocus`，APG 树模型）：`ArrowDown/ArrowUp` 线性移动（跳过禁用、边界不循环）、
  `ArrowRight` 折叠父展开/展开父进第一个子、`ArrowLeft` 展开父收起/否则回上层、
  `Home/End` 首/末、`Enter/Space` 先行内动作（link/button）否则切换父项、可打印字符 typeahead（按 label 匹配）、RTL 镜像。
  根 keydown 先调用调用方处理器，`preventDefault()` 后跳过树模型（官方 `handleRootKeyDown` 顺序）。
- 焦点视觉：`li:focus-visible` 发布 `--_focus-outline*`（`treeList.css`），行内容读取并绘制共享焦点环/抬起 z-index；
  hover/按压 overlay 由 `treeList.css` 提供。

粗主指针下，行按压由独立合成层绘制，释放时按主题退出时长和曲线淡出。
细主指针保留背景叠层。禁用行不绘制按压，减少动态效果时释放最长 200ms。

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| 布局动画 | 共享 motion 测量展开前后的位置，收起时保留退出分支并标记 `data-tree-exiting`，触摸模式使用行滑动。 |
| **useInteractionModalityTracking** | 焦点环模态跟踪未移植（焦点环由 CSS `:focus-visible` 决定，语义等价）。 |
| **useTouchPresentation** | 触摸判定未移植（官方仅用于决定是否启用自身布局动画；本版无动画）。 |
| **i18n** | chevron `aria-label` 使用官方 english fallback 字面量 `Toggle children`；`InternationalizationProvider` 就绪后应改为 `t('@astryx.treeList.toggleChildren')`。 |
| **主题开合标记** | 已接线 `useThemeIndicator('tree-disclosure')`（官方同款）：主题提供时渲染它且不旋转；内置 glyph 走 `components/Indicator` 的 `type="arrow"`。Vue 主题引擎尚未携带 `indicators` 字段（见 Indicator parity），当前恒走内置 glyph。 |
| **样式文件拆分** | 焦点环/overlay/press 的声明来自官方共享 `.stylex.ts`（不在 TreeList spec 内），放 `treeList.css` 以通过 L3；行/线/容器的声明全部在 `TreeList.vue` 的 `<style>`。 |

## 示例

```vue
<TreeList :items="items" density="compact" header="Project files" />

<TreeList :items="items" variant="noGuides" aria-label="Nested categories">
  <template #header><Text type="body">自定义 header</Text></template>
</TreeList>
```

```ts
const items = [
  {
    id: 'src',
    label: 'src',
    isExpanded: true,
    children: [
      {id: 'app', label: 'App.tsx'},
      {id: 'index', label: 'index.tsx', isSelected: true},
    ],
  },
  {id: 'readme', label: 'README.md', href: '/readme'},
];
```

## 验收

```
vitest: TreeList 26 用例 ✅
parity:dom TreeList ✅ 21/21 fixtures
parity:css TreeList ✅ 37/37 style keys（0 ❌ 0 ⚠️ 0 多余属性）
```
