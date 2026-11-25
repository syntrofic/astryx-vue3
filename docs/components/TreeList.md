# Tree List

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Table & List / TreeList · 官方源码 `TreeList`（1848 行）

An expandable tree structure for displaying hierarchical data with branch connector lines. Use it for file explorers, nested category browsers, or any interface that visualizes parent-child relationships. Under a finger, expanding a row glides the rows below it while its children fade in on the same timing, and a collapse plays it back; pass an `animatedLayout` handle for content after the tree to glide too.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`tree`、`hierarchy`、`nested`、`accordion`、`folder`、`expand`、`collapse`、`treeview`、`outline`

## Vue 用法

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
| `useTreeFocus.ts` | 官方 `hooks/useTreeFocus.ts` 的 Vue 移植（内部版）：方向键/Home/End/Enter/Space/typeahead、RTL 镜像、roving tabindex 修复与 `takeTabStop` |
| `typeaheadMatch.ts` | 官方 `utils/typeaheadMatch.ts` 逐条移植（fold/next buffer/前缀匹配/shortcut chord） |
| `treeListUtils.ts` | `isRenderable` / `collectExpandedKeys` / `findInitialTabbableId` / `isRtlElement` / `isSafeTreeLink` / `hasInteractiveAncestor`（官方分散在 utils/hooks，逐条内联并注释来源） |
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

## 偏差 / TEMP-PENDING

| 项 | 说明 |
| --- | --- |
| **布局动画子系统未移植** | 官方 `animatedLayout` / `useAnimatedLayout` / `LayoutChangeSnapshot` / `measureChanges` / `holdLayoutExit` / `_playLayoutChange` / `clipWhileMoving` / 触摸下的行滑动与 `data-tree-exiting` 收起退场。Vue 版收起立即卸载子树；行为（焦点回退）保留。`animatedLayout` 仅接受不读取。 |
| **press / clickable-container 细节** | `usePressFeedback` 已用共享 composables（按压控制器 + `data-astryx-press`），但官方 `rowPressLayerStyles.cell` 的合成层按压、`useClickableContainer` 的修饰键重新派发、中键新标签页、触摸命中带测量未移植：链接行点击简化为原生 `anchor.click()`。 |
| **useInteractionModalityTracking** | 焦点环模态跟踪未移植（焦点环由 CSS `:focus-visible` 决定，语义等价）。 |
| **useTouchPresentation** | 触摸判定未移植（官方仅用于决定是否启用自身布局动画；本版无动画）。 |
| **useFocusAcrossSwap** | 禁用切换时焦点跟随内层 anchor 的机制未移植。 |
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

## 一致性

# TreeList 一致性报告

- 官方来源：`packages/core/src/TreeList/TreeList.tsx`（769 行）+ `TreeListItem.tsx`（806 行）+
  `TreeListBranches.tsx`（166 行）+ `TreeListTypes.ts`（75 行）+ `index.ts`（32 行，合计 1848 行）+
  `TreeList.doc.mjs`；依赖 `src/hooks/useTreeFocus.ts`（674 行）、`src/utils/typeaheadMatch.ts`（161 行）、
  `src/hooks/isRtlElement.ts`、`src/utils/isRenderable.ts`、`src/utils/safeUrl.ts`、`src/hooks/useClickableContainer.ts`（选择器表）
- Vue 实现：`packages/core/src/components/TreeList/`
- 结论：DOM ✅（21/21 fixtures 逐节点一致）/ 样式 ✅（37/37 style keys，0 ❌ 0 ⚠️ 0 多余属性）/
  行为 ✅（展开收起、键盘 APG 树模型、roving tabindex、焦点回退、typeahead、RTL 镜像；
  布局动画与部分按压/链接子系统未覆盖，见下）
- 覆盖：fixtures 21 条 — default / nested-expanded（3 层、展开、折叠父、选中、禁用叶、description、
  href、target）/ deeper-expanded（祖先连续线 continues 分支）/ selected-parent / density(3) / variant(2) / header / header 与 aria-label·aria-labelledby 优先级 /
  aria-label / collapsed-parents / disabled-parent / data-testid / caller class / item className+style /
  unsafe-href / empty-description / empty-items；单测 26 条覆盖 SSR/aria/连接线 + 方向键/Home/End/Enter/Space、
  ArrowRight 展开与进子、ArrowLeft 收起回父、typeahead、roving tabindex 跟随、调用方 onKeyDown 拦截、
  收起焦点回退、禁用行不触发 onClick、禁用父项 chevron 惰性、VNode 内容（label/start/end）、
  链接行整行点击转发。

## 已登记偏差

- **无 DOM / 样式偏差**。官方 DOM 的内联样式逐字符镜像：
- **开合 glyph 由 `components/Indicator` 的 `type="arrow"` 渲染**：官方 fallback 是
  `<Icon icon="chevronRight" size="sm" color="inherit">`（官方无 `tree-disclosure` 内置
  组件），Vue 版用统一 seam 的 arrow glyph 产出同一 `astryx-icon` DOM。旋转/钉盒/过渡仍是
  TreeList 自己的 `chevronSvg` / `chevronExpanded` / `chevronCollapsed` 声明（L3 的 3 个
  style key 仍由 `TreeList.vue` 满足），因此 glyph 以 `state="collapsed"` 渲染、由
  `.astryx-tree-list-chevron[data-state]` 祖先规则旋转 —— 与官方「类驱动 transform」同形态，
  SSR 不产生内联 transform（parity:dom 21/21 不变）。
  - 行内容 wrapper 内联 `--_tree-indent: calc(N * var(--tree-list-indent)[ + var(--spacing-4) + var(--spacing-2)])`；
  - 连接线列内联 `inset-inline-start: calc(calc(var(--spacing-2) + var(--spacing-4) / 2 - var(--spacing-5) / 2) + N * var(--tree-list-indent))`；
  - 其余视觉 props 走官方 `themeProps` 的 `data-*`（`data-density` / `data-variant` / `data-selected` /
    `data-disabled` / `data-state`），默认值同样输出。
- **样式文件拆分（非偏差，L3 处理）**：`focusOutline`（`--_focus-outline*` 发布）、`interactionOverlay`
  （hover/按压 background-image）、press 释放 keyframes 来自官方**共享 .stylex.ts 模块**，不在
  `docs/specs/css/TreeList.json` 的 styleKeys 中；写进 .vue 会被判为多余属性，故放 `treeList.css`
  （由 `index.ts` 引入），与 `List/item.css`、`ClickableCard/pressOverlay.css` 同一做法。
  TreeList 自身（含 TreeListItem/TreeListBranches）的全部 37 个 style key 声明都在 `TreeList.vue` 内逐条转写。
- **`animatedLayout`**：官方布局动画句柄，Vue 版接受类型但不读取（**TEMP-PENDING（W10-A06：motion 子系统已落地，待接线）**）。

## 缺口 / 未覆盖（GAP 依赖见 docs/09）

| 项 | 影响与替换点 |
| --- | --- |
| **布局动画子系统**（**TEMP-PENDING，W10-A06：motion 子系统已落地，待接线**） | 官方 `useAnimatedLayout` / `LayoutChangeSnapshot` / `measureChanges` / `holdLayoutExit` / `playLayoutChange` / `clipWhileMoving` / `rowPressLayerStyles` 的滑动合成层 / `data-tree-exiting` 收起退场 / `useTouchPresentation` 触摸判定 / 动画下 chevron 的共享 motion 时序全部未移植。Vue 版：展开收起立即提交（子树直接挂载/卸载），行为与 a11y（焦点回退、aria-expanded、roving）保留；视觉为无动画的官方终态。官方把该能力当调用方可选增强（`animatedLayout`），不影响默认 DOM 结构。若后续移植 motion 模块，替换 `TreeList.vue` 的 `watch(expandedIds)` 与 `TreeListItem` 的 group 条件渲染。 |
| **按压/可点击容器细节**（**TEMP-PENDING，G1/G15**） | 已用 `composables/pressFeedback`（`data-astryx-press` 控制器）+ `treeList.css` 的官方 `backgroundImage`/释放动画近似；未移植：官方 `rowPressLayerStyles.cell` 的 compositor 按压层与 `useClickableContainer` 的修饰键重建点击、中键新标签页、触摸命中带测量（`cancelNestedPress` / `pressOnRow`）。链接行整行点击简化为原生 `anchor.click()`（嵌套控件、文本选择已跳过）。 |
| **useInteractionModalityTracking**（G15 共享 hooks；焦点环由 CSS `:focus-visible` 等价） | 焦点环输入模态跟踪未移植；焦点环由 CSS `:focus-visible` 绘制（语义等价）。 |
| **useFocusAcrossSwap** | 禁用切换时内层 anchor 焦点跟随未移植（禁用项 anchor 无 href，影响极小）。 |
| **i18n**（**TEMP-PENDING，W10-A02：`generated-english/TreeList` 已就绪，待接线**） | chevron `aria-label` 用官方 english fallback 字面量 `Toggle children`（官方经 `useComponentTranslator`）；`InternationalizationProvider` 落地后替换为 `t('@astryx.treeList.toggleChildren')`。 |
| **RTL 方向键未自动化测试** | 逻辑按官方 `isRtlElement`（读 computed direction）逐条移植，水平箭头在 RTL 下交换；jsdom 不会把 `dir` 属性继承进 computed style，故交互单测未覆盖 RTL，SSR/parity 不受影响。 |
| **主题指示器（useThemeIndicator 'tree-disclosure'）** | 已接线（官方同款）：`useThemeIndicator('tree-disclosure')` 有值时渲染主题标记（不旋转），否则内置 glyph 走 `components/Indicator` 的 `type="arrow"`。Vue 主题引擎尚未携带 `indicators` 字段（见 Indicator parity），因此当前恒走内置 glyph；主题条目落地后无需再改 TreeList。 |
| **TreeListItem`xstyle` / item.style 组合** | `item.xstyle` 按 ADR-5 合并为内联样式（fixtures 禁 `xstyle`，由 `item-class-and-style` fixture 覆盖 `item.style` 的内联行为）。 |

## 与官方的行为等价说明

- **受控/非受控展开集合**：官方 0.7.17 的 `TreeListProps` 没有 `expandedKeys`/`onExpandedChange`；
  展开语义 = `items[].isExpanded` 种子集合 + 内部覆盖 `Map`（用于点击/键盘切换）。
  Vue 版逐条复刻：`expandedKeysFromProps`（computed from items）+ `expandedKeysOverride`（ref Map），
  `expandedIds` 合成；`items` 替换后种子重算、覆盖保留（与官方一致）。
- **`*` 键**：官方 `useTreeFocus`（0.7.17）没有处理 `*`（展开全部同级）；Vue 版照官方行为不实现，
  APG 规范中的该键不在官方源码里，故不属于偏差。
- **roving tabindex**：种子 = 第一个选中且启用的行 → 第一个启用行 → 首行；挂载后 hook 修复（保留已有
  `tabindex="0"`）并随键盘移动；禁用行 `tabindex="-1"`。
- **header/aria 连线**：有 header 时 `ul[aria-labelledby=headerId]` 且 `aria-label` 不输出；
  无 header 时 `ul` 用调用方 `aria-label` / `aria-labelledby`（根 div 不输出这两个属性）。

## 复跑命令

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/TreeList/TreeList.test.ts
node scripts/parity/parity-css.mjs TreeList
node scripts/parity/parity-dom.mjs TreeList
node scripts/audit-contract.mjs
```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。