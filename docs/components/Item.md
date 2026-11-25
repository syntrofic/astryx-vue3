# Item

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Table & List / Item · 官方源码 `Item`（1325 行）

A single, flexible item primitive that unifies the "start content + label + description + end content" pattern across Astryx. Use it wherever you need a structured row: dropdown menus, selectors, contact lists, notifications, file browsers, and activity feeds.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`item`、`list-item`、`media-object`、`row`、`cell`、`entity`、`contact`、`notification`、`preview`

## Vue 用法

# Item（行布局原语）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Item/)
> `src/Item/Item.tsx`（1156 行）、`ItemDescriptionContext.tsx`（33）、
> `ItemLabelContext.tsx`（39）、`ItemListRowContext.tsx`（22）、
> `ItemMarkerColumnsContext.tsx`（25）、`ItemTrailingContext.tsx`（31）、
> `src/Item/index.ts`（19）、`Item.doc.mjs`；行为依赖
> `src/hooks/useClickableContainer.ts`、`src/utils/{isRenderable,mergeProps,chainEventHandlers,
> focusOutline.stylex,interactionOverlay.stylex,coarsePointer,disabledInteraction}.ts、
> `src/privateAttributes/{focusOwner,press}.stylex.ts`、`src/Link/{computeTargetAndRel,useLinkComponent}.ts`。
> 一致性报告：[docs/parity/Item.md](../../../../../docs/parity/Item.md)。

统一「startContent + label + description + endContent」行布局模式的通用原语：列表行、菜单行、
联系人行、通知行、选择器选项的共同上游。支持密度 / 对齐 / 标签描述堆叠或同行 / 多行截断 /
高亮 / 选中 / 禁用 / `as` 多态 / 点击（不可见 button）/ 链接（不可见 anchor）/ 委托模式
（嵌套控件持有键盘访问）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Item.vue` | SFC：根多态元素 + 行布局 + 交互 + `@layer astryx-base` 样式 |
| `Item.types.ts` | `ItemProps` / `ItemAlign` / `ItemDensity` / `ItemSwipeAction(s)` / `ItemSwipeActionVariant` / `ItemSwipeBehavior` / `Swipe`（re-export 自 `../Swipe`）/ `ItemContent` |
| `Item.fixtures.ts` | parity:dom 输入，43 条 fixtures |
| `Item.test.ts` | 38 用例：SSR 结构 / 枚举 / 交互 / 键盘 / 委托 / 上下文接缝 / 样式契约 |
| `ItemContext.ts` | 5 个内部接缝上下文（官方 `*Context.tsx` 的 Vue 等价物）+ provide/use 助手 |
| `../../composables/useClickableContainer.ts` | 官方 `useClickableContainer` 的代理点击/取消嵌套按压子集（共享 composable） |
| `index.ts` | 导出组件 + 类型 + 内部接缝 |
| `README.md` | 本文 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: ReactNode`（必填） | `label?: VNodeChild` + `#label` 插槽 | Vue 允许插槽替代 prop，故类型上可选；两者都缺渲染空标签 |
| `marker` / `startContent` / `description` / `endContent` | 同名 prop + 同名插槽（`#marker` / `#startContent` / `#description` / `#endContent`） | 内容优先取插槽，其次 props；fixtures 只走 props（官方无默认插槽） |
| `as?: 'div' \| 'li' \| 'span' \| ElementType` | `as?: string \| Component` | `<component :is="as">`；组件 + `href` 时根元素即链接（`isLinkRoot`） |
| `align` / `density` / `layout` | 同名同类型同默认值 | `themeProps('item', {density, align, …})` → `data-density` / `data-align` |
| `labelLines` / `descriptionLines` | 同名 | 1 行 → 单行省略；>1 → `-webkit-box` + **内联自定义属性**（镜像官方 StyleX 动态类+变量，ADR-4） |
| `onClick` | `onClick` prop | 渲染不可见 `<button type="button">`；禁用时 `aria-disabled` + 点击/Enter/Space 拦截 |
| `href` / `target` / `rel` | 同名 | 渲染不可见 `<a>`（经 LinkProvider / 自定义 link 组件）；`_blank` 自动补 `noopener noreferrer` |
| `interactiveRef: RefObject<HTMLElement>` | `interactiveEl: HTMLElement \| null` | 委托模式：不渲染第二个 tab 停点，表面点击代理给控件，选中时把 `aria-current` 写到控件 |
| `isHighlighted` / `isSelected` / `isDisabled` | 同名同默认值 | 反射 `data-highlighted` / `data-selected` / `data-disabled` |
| `swipe` / `swipeActions` / `swipeBehavior` | 同名 | `swipe` 由 `createSwipe` 生成；行根接 `swipeHostOf(...).attach`（根样式 + `SwipeActionsLayer` + key 桥）。deprecated `swipeActions`/`swipeBehavior` 保留，`swipe` 优先（见 `docs/parity/Swipe.md`） |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5） |
| `className` / `style` / `id` / `role` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | `inheritAttrs:false` + 显式合并；`aria-current` / `aria-selected` / `aria-disabled` 由组件计算后落位 |
| `ref?: React.Ref<HTMLElement>` | 组件 `ref` → `el` | `defineExpose({el: rootEl})` |
| `data-testid` | attrs 透传 | 与官方一致落在根元素 |

内容插槽名沿用官方 prop 名（`#startContent` / `#endContent` / `#label` / `#description` / `#marker`），
与 ListItem 的 `#start` / `#end` 命名不同——List 改为复用 Item 时需一次性迁移。

## DOM 契约（与官方逐字符一致）

默认（纯内容）：

```html
<div class="astryx-item" data-density="balanced" data-align="center">
  <span class="astryx-item__content">
    <span class="astryx-item__label astryx-item__label--truncate">Item label</span>
    <span id="v-0" class="astryx-item__description astryx-item__description--truncate">Supporting</span>
  </span>
</div>
```

可点击（不可见 button，标记在获得焦点的元素上）：

```html
<div data-astryx-pressable="" class="astryx-item astryx-item--interactive" data-density="balanced" data-align="center">
  <button type="button" aria-current="true" data-astryx-focus-owner=""
          class="astryx-item__control astryx-item__control--button">
    <span class="astryx-item__label …">L</span>
  </button>
</div>
```

链接（不可见 anchor；`_blank` 自动补 rel）：

```html
<a target="_blank" rel="noopener noreferrer" data-astryx-focus-owner=""
   class="astryx-item__control astryx-item__control--anchor" href="/a">…</a>
```

禁用链接（保留 tab 停点，无目的地）：`<a role="link" aria-disabled="true" tabindex="0">`。
委托模式：根元素是 `<div data-pressable-container="true">`，没有 button/anchor，内容为普通 span。

- 稳定契约：`.astryx-item` + `data-density` / `data-align` / `data-highlighted` / `data-selected` /
  `data-disabled` + `data-astryx-pressable`（交互行）+ `data-pressable-container`（委托行）；
  主题 CSS（`theme.css`）依赖 `.astryx-item[data-selected="selected"]` 等选择器，名字逐字符一致。
- 内部类全部是 `astryx-item__<part>` / `astryx-item--<modifier>`（parity 归一化忽略）。
- `labelLines > 1` / `descriptionLines > 1` 走**内联自定义属性 + 类规则**
  （`--astryx-item-label-lines` / `--astryx-item-description-lines` + `-webkit-line-clamp: var(...)`），
  与官方 StyleX 动态样式的编译产物同构（官方为哈希变量，parity 归一化忽略变量名）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| Swipe（`swipe` / `swipeActions` / `swipeBehavior`） | **已清（2026-11-25）** | `components/Swipe/` 已移植并接线：`swipeHostOf(...).attach` 决定服务门并带来根样式 + `SwipeActionsLayer`；行根转发 `keydown` 进桥（Escape 关闭打开的行）；deprecated 路径按官方 lazy + Suspense 语义只在挂载后渲染。手势/动画曲线为最小等价（TEMP-PENDING，见 `docs/parity/Swipe.md`）。 |
| `useClickableContainer` | **已清（共享 composable）** | 组件内副本已迁移为 `packages/core/src/composables/useClickableContainer.ts`（官方 hook 的公开子集：`proxySurfaceClick` / `cancelNestedPress` / `chainEventHandlers`、`INTERACTIVE_SELECTORS` 逐字符一致）。完整 container↔input 焦点转发与 `isLayerSurface` WeakSet 判定仍为子集（以最近 `data-astryx-layer-root` 近似）。 |
| 触摸按压的 compositor 层 / 动画 | **已清（`pressLayer.css`）** | 官方 `privateAttributes/press.stylex.ts` 的 `rowPressLayerStyles.cell` 已逐条复刻：粗指针 + 按压中的 `::before` 合成层（`z-index:-1`、`isolation:isolate`）+ opacity 1→0 的释放 keyframes（`--duration-exit`/`--ease-exit`、Reduce Motion 上限）。由 `index.ts` 引入，parity:css 不计入 .vue 声明集（同 ClickableCard 先例）。 |
| 内部上下文非 layer-scoped | **依赖阻塞（Layer）** | 官方 `createSharedContext` 在 Layer 边界复位；Vue 用普通 `InjectionKey` + 默认值。前置条件：Layer 提供 surface 级复位钩子（等价官方 `LayerContentBoundary`）+ 新增 `composables/createLayerScopedContext`，再替换 Item 的 5 个接缝。 | |
| 命名插槽 | Vue 扩展 | 官方只有 props（ReactNode）；Vue 额外支持同名插槽（`#label` 等），内容优先。不改变 DOM。 |
| `label` 类型可选 | Vue 类型映射 | 官方必填；Vue 允许插槽替代，故 `label?`。运行时两者都缺时渲染空标签。 |
| `interactiveRef` → `interactiveEl` | API 映射 | Vue 惯例（与 ListItem 一致）：传 DOM 元素而非 RefObject。 |
| `swipeBehavior` 默认 `'reveal'` | 语义一致 | 消费处 `?? 'reveal'`（类型上可选，等价官方默认）。 |
| `ItemContent = VNodeChild` | 类型映射 | 官方 ReactNode → Vue VNodeChild；富内容传 VNode（`h(...)` 或模板插槽）。 |

## 复用清单（已移植组件可改为复用 Item）

以下 Vue 组件目前**内联复刻**了 Item 的行布局/交互；官方侧它们都是 `Item` 的组合消费者。
Item 已就绪，可由 Lead 安排逐个替换（替换时同步迁移内部类名与插槽名，并删除各自的行样式）：

| 已移植组件 | 官方组合关系 | 当前状态 | 迁移要点 |
| --- | --- | --- | --- |
| `List/ListItem.vue` | 直接 `<Item>` + `ItemListRowContext` / `ItemMarkerColumnsContext` / `ItemLabelNeededContext` / `ItemTrailingContext` | 内联 Item 布局子集（`List/item.css`） | 用 `Item` 承载 start/label/description/end/trailing；marker 走 `ItemMarkerColumnsContext`；删除 `item.css` 的 Item 声明 |
| `CheckboxList/CheckboxListItem.vue` | `<ListItem>`（→ Item）+ 从 `ItemDescriptionContext` 读描述 id | 自建行布局 + `CheckboxListItemDescriptionContext` | 改为 `<ListItem interactiveEl={checkboxEl}>`；`aria-describedby` 改用 `useItemDescription()` |
| `RadioList/RadioListItem.vue` | 直接 `<Item>`（`role="radio"`、`interactiveEl`） | 自建行布局（`astryx-radio-list-item__*`） | 用 `Item` 承载行；radio 圆点进 `startContent`/`marker`；按压抑制改 `Item` 的 overlay 组合 |
| `DropdownMenu/MenuRow.vue`（DropdownMenuItem / CheckboxItem / RadioItem / SubMenu 共用） | 四个官方组件都直接 `<Item role="menuitem*">` | 自建行布局 + `data-density="balanced"` / `data-align="center"` 手写 | 用 `Item role="menuitem"` 承载；marker/element 槽直接映射；`--_item-label-color` 用于 destructive |
| `Selector/SelectorOption.vue` | 直接 `<Item>` + 内嵌样式覆盖（padding 0 等） | 自建行布局（文件内 TEMP-PENDING 已注明「Item 就绪后改为复用」） | 用 `Item` + `xstyle` 承载；`data-density` / `data-align` 交给 Item 默认值 |

间接收益：`ContextMenu` 经 `renderContextItems.ts` 渲染 `DropdownMenuItem`，
它随 `MenuRow.vue` 的替换自动对齐 Item 的行语义（`MoreMenu` 为独立的展开器，不经过行组件）。

## 示例

```vue
<script setup lang="ts">
import {Item} from '@syntrofic/core/Item';
</script>

<template>
  <!-- 纯展示行 -->
  <Item label="Ada Lovelace" description="Engineering" density="compact">
    <template #startContent><Avatar name="Ada Lovelace" size="sm" /></template>
    <template #endContent><Badge label="Admin" /></template>
  </Item>

  <!-- 可点击行（不可见 button 持有焦点/键盘语义） -->
  <Item label="Renaming" description="2 files" @click="rename" />

  <!-- 链接行（不可见 anchor；_blank 自动 noopener noreferrer） -->
  <Item label="Docs" href="/docs" target="_blank" rel="external" />

  <!-- 菜单行：父级持有键盘访问，onClick 直接落根元素 -->
  <Item role="menuitem" label="Edit" @click="edit" />

  <!-- 委托模式：复选框是唯一 tab 停点，行放大点击目标 -->
  <Item :interactive-el="checkboxEl" label="Notifications" is-selected />

  <!-- 多行截断 + first-line 对齐 -->
  <Item label="A long wrapping label" :label-lines="2" align="first-line"
        description="Supporting text" />
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Item   # 38 passed
node scripts/parity/parity-dom.mjs Item                          # 43 fixtures ✅
node scripts/parity/parity-css.mjs Item                          # 28 ✅ / 2 ⚠️（见 parity 文档）
```

## 复用落地状态（Wave 7 更新，Lead 维护）

| 组件 | 状态 |
| --- | --- |
| `List/ListItem.vue` | ✅ 已复用 Item（删除 `item.css` 232 行 + 脚本/模板 205 行，parity 40/40 不变） |
| `DropdownMenu/MenuRow.vue`（Item/CheckboxItem/RadioItem/SubMenu 共用） | ✅ 已复用 Item（ContextMenu 经此自动受益） |
| `Selector/SelectorOption.vue` | ✅ 已复用 Item |
| `CheckboxList/CheckboxListItem.vue`、`RadioList/RadioListItem.vue` | 🚧 Wave 7 进行中 |

复用带来的额外收益：`DropdownMenu` 链接行按官方 `computeTargetAndRel` 补全 `noopener noreferrer`、禁用链接行改为「保留 role/tabindex=-1/aria-disabled 且无 href 的 `<a>`」——这两处都是旧内联实现漏掉的真实偏差，靠复用同一份 Item 才对齐。

## 一致性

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。