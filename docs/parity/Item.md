# Item 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Item/Item.tsx`（1156 行）+
  `ItemDescriptionContext.tsx`（33）/ `ItemLabelContext.tsx`（39）/ `ItemListRowContext.tsx`（22）/
  `ItemMarkerColumnsContext.tsx`（25）/ `ItemTrailingContext.tsx`（31）/ `index.ts`（19）/
  `Item.doc.mjs`；行为依赖 `src/hooks/useClickableContainer.ts`、`src/utils/{isRenderable,
  mergeProps,chainEventHandlers,focusOutline.stylex,interactionOverlay.stylex,coarsePointer,
  disabledInteraction}.ts`、`src/privateAttributes/{focusOwner,press}.stylex.ts`、
  `src/Link/{computeTargetAndRel,useLinkComponent}.ts`、`src/Swipe/{swipeHost.ts,
  swipeHost.stylex.ts}`（Swipe 接线，见 `docs/parity/Swipe.md`）。
- Vue 实现：`packages/core/src/components/Item/`
  （`Item.vue` / `Item.types.ts` / `Item.fixtures.ts` / `Item.test.ts` / `ItemContext.ts` /
  `pressLayer.css` / `index.ts` / `README.md`；委托点击规则在
  `../../composables/useClickableContainer.ts`）
- **结论：DOM ✅ / 样式 ✅（2 条 ⚠️ 已解释：`firstLineSlot` 的 `content` 引号归一化、`lineClamp`
  动态值 CSS 变量间接）/ 行为 ✅（Swipe 已接线；仅 layer-scoped context 为依赖阻塞，见偏差）**
- 覆盖：fixtures **43** 条；默认/描述/3 密度/3 对齐/start·end·marker 槽/形状 inline 两个分支/
  截断（单行 1、多行 2/3、label+description 组合）/高亮/选中（`aria-selected` 与
  `aria-current` 回退）/禁用（含父级 role 分支）/链接（`_blank` rel 合并、禁用无目的地）/
  `as` 多态（div/li/span）/调用方 attrs·style·aria。组件单测 **43** 例
  （SSR 结构 + 点击/键盘 + 委托模式 + 5 个上下文接缝 + 样式契约 + 触摸按压合成层 +
  useFocusAcrossSwap 焦点迁移）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node_modules/.bin/vitest run packages/core/src/components/Item
#   41 passed

node scripts/parity/parity-dom.mjs Item
#   Item（43 fixtures）→ fixtures ✅ 43 / ❌ 0 · 组件 1/1 通过

node scripts/parity/parity-css.mjs Item
#   keys 30 · ✅ 28 · ⚠️ 2 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json 2>&1 | grep components/Item/
#   （无输出：Item 目录 0 个类型错误；其余目录的既有错误非本人范围）
```

L3 数据源：`docs/specs/css/Item.json`（30 个 style key：`styles` 26 + `dynamicStyles.lineClamp`
+ `densityStyles` 3）。官方 imports 的共享模块声明（`theme.json` / `utils.json` /
`privateAttributes.json` / `Swipe.json`）计入「允许的额外属性」，因此 focus ring
（`outline-*`）、interaction overlay（`background-image` / `--_press-paint*` /
`--astryx-press-alpha`）不判为多余声明。

## style key 明细（30 个）

| 分组 | 结果 |
| --- | --- |
| `root` / `markerContent` / `markerContentFirstLine` / `alignStart` / `alignFirstLine` | ✅（9 / 6 / 1 / 1 / 1） |
| `interactive` / `highlighted` / `selected` / `disabled` / `linkRoot` / `disabledContent` | ✅（5 / 1 / 1 / 2 / 2 / 1） |
| `invisibleButton` / `invisibleAnchor` / `content` / `inlineContent` / `inlineLabel` / `inlineDescription` | ✅（9 / 10 / 5 / 3 / 1 / 2） |
| `label` / `labelSingleTruncate` / `labelMultiTruncate` | ✅（3 / 3 / 3） |
| `description` / `descriptionSingleTruncate` / `descriptionMultiTruncate` | ✅（3 / 3 / 3） |
| `startContent` / `endContent` | ✅（2 / 3） |
| `compact` / `balanced` / `spacious` | ✅（1 / 1 / 2，`--_item-inset-inline` 仅校验存在性） |
| `firstLineSlot` | ⚠️ 见下（`content`） |
| `lineClamp`（dynamic） | ⚠️ 见下（ADR-4 已批准模式） |

### ⚠️ 明细 1：`firstLineSlot` 的 `content`

- 官方 spec 值（StyleX `firstThatWorks('"\\200B" / ""', '"\\200B"')`）在 spec JSON 里是
  `"\200B / "` / `"\200B"`（提取器已做引号归一化）。
- 我们写 `content: '\200B' / '';`（CSS 源码，语义完全相同：零宽空格 + 空 alt 文本）。
- parity-css 对**我们的声明**取原始 CSS 文本（不做引号归一化），因此值文本不同 → ⚠️。
  与 ClickableCard 的 `content: ''` ⚠️ 同类：**工具归一化差异，非实现偏差**。其余 6 条
  声明（`inline-size` / `overflow` / `font-size` / `line-height` / `align-items`）一致。

### ⚠️ 明细 2：`lineClamp`（dynamic style）

- 官方 `dynamicStyles.lineClamp(lines)` 编译为「原子类 `-webkit-line-clamp: var(--x-WebkitLineClamp)`
  + 元素内联变量」。
- Vue 按 ADR-4 用「可读变量 `--astryx-item-label-lines` + 类规则
  `-webkit-line-clamp: var(--astryx-item-label-lines)`」，并在 `labelLines > 1` 时把
  `--astryx-item-label-lines: <lines>` 内联到标签元素（`descriptionLines` 同构）。
- parity-css 对「源码层动态值 → `var(--astryx-*)`」判 ⚠️（ADR-4 已批准模式）；
  parity:dom 实测 `@style` 一致（归一化后自定义属性数量/值相同，变量名忽略），
  故 DOM 层 ✅。视觉与截断行为与官方一致。

## 已登记偏差

1. **Swipe 已接线（本条已清，2026-11-25）**：官方 `Item.tsx` L723-L773 / L1009-L1030 /
   L1141-L1153 的接线已复刻——`swipeHostOf(swipe)?.attach({role,isDisabled,isDelegate,
   isLinkRoot}, setSwipeBridge)` 决定是否服务并带来根样式 + `SwipeActionsLayer`；行根
   在 swipe 服务时转发 `keydown` 进桥（Escape 关闭打开的行），官方 `swipeHandlers` 在
   `restProps` 之后展开、覆盖调用方 `onKeyDown` 的语义保留。deprecated
   `swipeActions` / `swipeBehavior` 路径同样接线（`swipe` 优先；dev warnings 复刻：
   commit 多条目、两者同时传入），层按官方 `lazy` + `Suspense fallback={null}` 语义
   只在客户端挂载后渲染（SSR/首帧无面板，见 `docs/parity/Swipe.md` 偏差 2）。
   手势/动画运行时为最小等价（TEMP-PENDING，W10-A11：`w11-gestures`/`w11-motion` 已落地，手势/动画接线待做；
   升级；状态机与释放规则已等价）。`servesSwipeActions` 未作为 Item 导出——官方是
   内部导出，仅 List 使用；`ListItem` 现直接经 `swipeWithItemKey` 交给 Item。
2. **`useClickableContainer` 已改为共享 composable（本条已清）**：原组件内副本
   `Item/itemClickableContainer.ts` 迁移为 `packages/core/src/composables/useClickableContainer.ts`
   （官方 `src/hooks/useClickableContainer.ts` 的公开子集：`proxySurfaceClick` /
   `cancelNestedPress` / `chainEventHandlers`；`INTERACTIVE_SELECTORS` 逐字符一致）。
   仍为子集：官方完整 `useClickableContainer` 的 container↔input 焦点转发与
   `isLayerSurface`（Tooltip/HoverCard WeakSet）仍以「最近的 `data-astryx-layer-root`」近似；
   随输入族组件移植补齐（登记于「未覆盖」）。
3. **触摸按压的 compositor 层（本条已清）**：官方 `rowPressLayerStyles.cell`
   （`privateAttributes/press.stylex.ts`）现在由 `Item/pressLayer.css` 逐条复刻：
   粗指针 + 按压中才出现 `::before` 合成层（`position:absolute; inset:0; z-index:-1;
   border-radius:inherit; background-color: var(--color-overlay-pressed)`，
   `isolation:isolate`），`data-astryx-press="on"` 立即全显、`"fading"` 跑
   opacity 1→0 的 keyframes（`--duration-exit` / `--ease-exit`，Reduce Motion 上限
   `min(--duration-exit, 200ms)`）；细指针保留主线程 `--_press-paint-image` 臂。
   因 `animation-name` 引用 keyframes，声明按 ClickableCard/pressOverlay.css 先例放
   独立 CSS，由 `Item/index.ts` 引入（parity:css 不计入 .vue 声明集）。
4. **内部上下文非 layer-scoped（依赖阻塞）**：官方 `createSharedContext` 在 Layer 边界复位；
   Vue 用普通 `InjectionKey` + 默认值。每个 Item 为自己子树重新 provide 的
   嵌套复位语义已保留（含 `ItemTrailingContext` 的嵌套 Item 隔离）。
   **前置条件（可执行）**：Layer 需提供 surface 级复位钩子（等价官方
   `LayerContentBoundary`）：在 `Layer.vue` 的 surface 内容处，对注册过的
   layer-scoped `InjectionKey` 逐个 `provide(key, 默认值)`；随后 `composables/` 新增
   `createLayerScopedContext(name, version, defaultValue)`（模块级注册表）并把 Item 的
   5 个接缝、`Link/TextClampContext`、`RadioListContext/RadioListReasonContext` 改为该 helper。
   Layer.vue 不在本批写入范围，故本条暂缓。
5. **内部接缝在 `index.ts` 上导出**：官方 `*Context.tsx` 是包内部模块，其他组件直接 import；
   Vue 禁止组件目录互相 import 私有文件（契约 §1），因此在 `Item/index.ts` 暴露
   `ItemDescriptionContext` 等 5 个接缝与 provide/use 助手（标 `@internal`）。这是导出集合
   相对官方的**增量**，供 CheckboxList/RadioList/List/菜单复用 Item 时注入。
6. **命名插槽是 Vue 扩展**：官方内容只接受 ReactNode props；Vue 额外支持同名插槽
   （`#marker` / `#startContent` / `#label` / `#description` / `#endContent`），内容优先取插槽。
   不改变 DOM；fixtures 只走 props（官方无默认插槽，React children 会被组件忽略）。
7. **`label` 类型可选**：官方必填；Vue 允许 `#label` 插槽替代，类型上为 `label?`。
   运行时两者都缺时渲染空标签（与官方传空内容等价）。
8. **`interactiveRef` → `interactiveEl`**：Vue 惯例传 DOM 元素（与 ListItem 一致）；
   委托模式的点击代理、`data-pressable-container`、`aria-current` 同步语义保留。
   委托路径现在补齐官方 `useClickableContainerProxy` 的 `disabled` 早退。
9. **`as` 组件 + href 的根链接**：Vue 用 `<component :is>`；`as` 为组件且给 `href` 时根元素即
   链接，地址/target/rel 落根（禁用时不渲染目的地），与官方 `isLinkRoot` 一致。
10. **`content` 引号 ⚠️**：见上（工具归一化差异）。
11. **`xstyle` 语义**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5）。
12. **dev warning**：保留官方 `interactiveEl` 与 `onClick`/`href` 互斥、Swipe 的
    commit 多条目、`swipe` 与 deprecated props 同时传入的开发期警告
    （`useDevWarning`，提交后、每实例一次）。
13. **`useFocusAcrossSwap` 已补（本条已清）**：新增 `composables/useFocusAcrossSwap.ts`，
    在 `isDisabled` 切换导致 RowAnchor（router 组件 ↔ 原生 `<a>`）替换时：只有旧节点已
    从文档移除且焦点掉到页面（`activeElement` 为 `null`/`body`）才把焦点交给新元素；
    同一节点 detach/re-attach 不拉回焦点（官方 FR4 语义）。

## 未覆盖 / 后续

- **Swipe 动画曲线**：层、状态机与输入层（`composables/gestures` 的 `createPan`，
  含触控板连续滚动）已接线；settle 的 UIKit spring / Reduce Motion 交叉淡入属
  `createDragToSnapPoints`/`w11-motion` 前置条件（见 `docs/parity/Swipe.md`）。
- **layer-scoped contexts 的 Layer 边界复位**（依赖阻塞，见偏差 4）：需 Layer 提供 surface
  级复位钩子。
- **触摸命中带测量**：官方 List 行在粗指针下的 `useTouchHitArea`（`utils/hitArea.ts`）不在
  Item 内（Item 自身不引用该 hook）；Item 的触摸目标扩展由 List/RadioListItem 等宿主负责。
  测量子系统已移植并在这些宿主接线（见 `docs/parity/composables.md` §5）；Item 本身不是
  命中带宿主，无需改动。
- **完整 `useClickableContainer`**：container↔input 焦点转发、`isLayerSurface` 的
  Tooltip/HoverCard WeakSet 判定（当前以最近 `data-astryx-layer-root` 近似）。
- **travelling animatedLayout**：官方 List 的布局动画子系统（`useAnimatedLayout`）不属 Item。
- **L5 视觉**：parity:visual 未跑（Playwright/官方 Storybook 截图不可用）。
- **委托模式的完整 ARIA 同步**：官方仅同步 `aria-current`（本版一致）；其余标记由调用方控件负责。
- **`as` 为自定义组件 + 非字符串 ref**：Vue 的 `ref` 落在组件实例上，内部解析 `$el`；SSR 无 ref。

## 复用状态（Lead 更新，Wave 7）

已复用：`List/ListItem`、`DropdownMenu/MenuRow`（含 ContextMenu）、`Selector/SelectorOption`。
进行中：`CheckboxList/CheckboxListItem`、`RadioList/RadioListItem`。
复用后暴露并修正的真实偏差：`target="_blank"` 的 `noopener noreferrer`、禁用链接行的 `<a>` 语义、行内部结构顺序。
