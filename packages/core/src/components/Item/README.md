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
| Swipe（`swipe` / `swipeActions` / `swipeBehavior`） | 已接源码 | 行复用 Swipe 的手势、停靠以及确认进度通道。旧动作面板在挂载后按需载入。真机手势和退场仍待浏览器核验，见 `docs/parity/Swipe.md`。 |
| `useClickableContainer` | **已清（共享 composable）** | 组件内副本已迁移为 `packages/core/src/composables/useClickableContainer.ts`（官方 hook 的公开子集：`proxySurfaceClick` / `cancelNestedPress` / `chainEventHandlers`、`INTERACTIVE_SELECTORS` 逐字符一致）。完整 container↔input 焦点转发与 `isLayerSurface` WeakSet 判定仍为子集（以最近 `data-astryx-layer-root` 近似）。 |
| 触摸按压的 compositor 层 / 动画 | **已清（`pressLayer.css`）** | 官方 `privateAttributes/press.stylex.ts` 的 `rowPressLayerStyles.cell` 已逐条复刻：粗指针 + 按压中的 `::before` 合成层（`z-index:-1`、`isolation:isolate`）+ opacity 1→0 的释放 keyframes（`--duration-exit`/`--ease-exit`、Reduce Motion 上限）。由 `index.ts` 引入，parity:css 不计入 .vue 声明集（同 ClickableCard 先例）。 |
| 内部上下文非 layer-scoped | **依赖阻塞（Layer）** | 官方 `createSharedContext` 在 Layer 边界复位；Vue 用普通 `InjectionKey` + 默认值。前置条件：Layer 提供 surface 级复位钩子（等价官方 `LayerContentBoundary`）+ 新增 `composables/createLayerScopedContext`，再替换 Item 的 5 个接缝。 | |
| 命名插槽 | Vue 扩展 | 官方只有 props（ReactNode）；Vue 额外支持同名插槽（`#label` 等），内容优先。不改变 DOM。 |
| `label` 类型可选 | Vue 类型映射 | 官方必填；Vue 允许插槽替代，故 `label?`。运行时两者都缺时渲染空标签。 |
| `interactiveRef` → `interactiveEl` | API 映射 | Vue 惯例（与 ListItem 一致）：传 DOM 元素而非 RefObject。 |
| `swipeBehavior` 默认 `'reveal'` | 语义一致 | 消费处 `?? 'reveal'`（类型上可选，等价官方默认）。 |
| `ItemContent = VNodeChild` | 类型映射 | 官方 ReactNode → Vue VNodeChild；富内容传 VNode（`h(...)` 或模板插槽）。 |

## 复用

ListItem、CheckboxListItem、RadioListItem、DropdownMenu 的 MenuRow，以及 SelectorOption 均通过 Item 渲染行。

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
