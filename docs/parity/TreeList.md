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

粗主指针下，行按压由独立合成层绘制，释放时按主题退出时长和曲线淡出。
细主指针保留背景叠层。禁用行不绘制按压，减少动态效果时释放最长 200ms。

公开 `@syntrofic/core/hooks` 的 `useTreeFocus` 可用 `useTreeFocus<HTMLUListElement>()` 创建 `treeRef`，在元素上绑定返回的键盘和焦点处理器。TreeList 使用内部版本在收起时移交 Tab 停靠点。新的模板引用、动态树项和跨文档焦点处理已核对源码，待浏览器验收。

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
- 布局动画使用调用方手柄，触摸环境省略手柄时由树自行创建。收起时保留退出中的分支并将它们从键盘顺序移除。连续手势和提交帧待核验。

启用的链接行使用共享 LinkProvider 保留真实链接。整行主键点击保留修饰键，
文本选择和嵌套控件保留各自的行为；空白行面的中键点击通过共享容器打开新标签页。
切换禁用状态时，共享焦点跟随机制在焦点落回页面时恢复替换前内层链接的焦点。

## 缺口 / 未覆盖（GAP 依赖见 docs/09）

| 项 | 影响与替换点 |
| --- | --- |
| **布局动画** | 展收使用共享 layout handle。粗指针无外部句柄时，对有限的局部动画裁切树底部，保留焦点轮廓以及两侧溢出。动画结束、被中断或组件卸载时恢复原样。布局动画可用性跟随共享 animator。 |
| **useInteractionModalityTracking**（G15 共享 hooks；焦点环由 CSS `:focus-visible` 等价） | 焦点环输入模态跟踪未移植；焦点环由 CSS `:focus-visible` 绘制（语义等价）。 |
| **i18n**（**TEMP-PENDING，W10-A02：`generated-english/TreeList` 已就绪，待接线**） | chevron `aria-label` 用官方 english fallback 字面量 `Toggle children`（官方经 `useComponentTranslator`）；`InternationalizationProvider` 落地后替换为 `t('@astryx.treeList.toggleChildren')`。 |
| **RTL 方向键未自动化测试** | 逻辑按官方 `isRtlElement`（读 computed direction）逐条移植，水平箭头在 RTL 下交换；jsdom 不会把 `dir` 属性继承进 computed style，故交互单测未覆盖 RTL，SSR/parity 不受影响。 |
| **主题指示器（useThemeIndicator 'tree-disclosure'）** | 已接线（官方同款）：`useThemeIndicator('tree-disclosure')` 有值时渲染主题标记（不旋转），否则内置 glyph 走 `components/Indicator` 的 `type="arrow"`。Vue 主题引擎尚未携带 `indicators` 字段（见 Indicator parity），因此当前恒走内置 glyph；主题条目落地后无需再改 TreeList。 |
| **TreeListItem`xstyle` / item.style 组合** | `item.xstyle` 按 ADR-5 合并为内联样式（fixtures 禁 `xstyle`，由 `item-class-and-style` fixture 覆盖 `item.style` 的内联行为）。 |

## 2026-11-26 签名核对

- `useTreeFocus` 公开签名与官方 `dist/hooks/useTreeFocus.d.ts` 逐项对齐（options 全部可选、
  返回 `treeRef`/`handleFocus`/`handleKeyDown`/`focusFirst`/`focusLast`）。审计标记的差异均为
  合法 Vue 适配：`options` 接受 `MaybeRefOrGetter`；另有一个内部重载（`{treeEl}` 外部注入 ref，
  返回交集多出内部 `takeTabStop`）供 TreeList 收起父项时手动移交 tab stop；`handleFocus` 的
  event 参数为可选（可不带参调用）。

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
