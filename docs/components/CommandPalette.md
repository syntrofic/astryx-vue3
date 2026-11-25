# Command Palette

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Overlay / CommandPalette · 官方源码 `CommandPalette`（1944 行）

Root component. Manages open state, search, keyboard navigation, and composition slots.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `isOpen` | `boolean` | ✅ | `` | Whether the command palette dialog is visible. |
| `onOpenChange` | `(isOpen: boolean) => void` | ✅ | `` | Called when the palette visibility changes. |
| `searchSource` | `SearchSource<T>` | ✅ | `` | Search source providing items via search(query) and bootstrap(). Use createStaticSource for static lists. |
| `input` | `ReactNode` |  | `<CommandPaletteInput />` | Input slot. Defaults to CommandPaletteInput with standard behavior. |
| `footer` | `ReactNode` |  | `<CommandPaletteFooter />` | Footer slot. Defaults to CommandPaletteFooter showing keyboard hints. |
| `renderItem` | `(item: T, isSelected: boolean) => ReactNode` |  | `` | Per-item render function for non-interactive presentation content such as labels, icons, descriptions, and shortcut hints. Do not return buttons or links inside the option. Auto-grouping by auxiliaryData.group is preserved. When omitted, renders label text. |
| `emptySearchText` | `ReactNode` |  | `'No results'` | Content shown when a search query returns no results. |
| `emptyBootstrapText` | `ReactNode` |  | `'Type to search'` | Content shown when there is no search query and bootstrap() returns nothing. |
| `value` | `string` |  | `` | Controlled selected value for picker mode. |
| `onValueChange` | `(value: string) => void` |  | `` | Called when the selected value changes in picker mode. |
| `label` | `string` |  | `'Command palette'` | Accessible label for the command palette dialog. |
| `width` | `number \| string` |  | `640` | Width of the dialog. |
| `maxHeight` | `number \| string` |  | `480` | Maximum height of the dialog. |
| `isInline` | `boolean` |  | `false` | Renders command palette content inline without modal behavior. Automatically disables input auto-focus and initial highlighted-item auto-scroll. For documentation previews and showcases only. |

**关键词**：`command`、`spotlight`、`launcher`、`omnibox`、`quicksearch`、`palette`、`finder`、`search`、`modal`、`dialog`、`navigation`、`commandmenu`、`cmdk`

## Vue 用法

# CommandPalette（Astryx → Vue 3）

> 官方来源：`@astryxdesign/core@0.7.17` 的 `src/CommandPalette/`（1944 行 + 依赖）：
> `CommandPalette.tsx`(747)、`CommandPaletteInput.tsx`(385)、`CommandPaletteItem.tsx`(229)、
> `CommandPaletteFooter.tsx`(132)、`CommandPaletteList.tsx`(117)、`CommandPaletteGroup.tsx`(112)、
> `CommandPaletteEmpty.tsx`(96)、`CommandPaletteContext.ts`(62)、`busyStartSettle.ts`(30)、
> 4 个 `*.doc.mjs`。本目录为 Vue 3 逐行移植。

## 文件

| 文件 | 作用 |
| --- | --- |
| `CommandPalette.vue` | 根组件：Dialog + Layout（header/content/footer）+ 搜索/过滤/分组/键盘/aria |
| `CommandPaletteInput.vue` | 搜索输入（`role=combobox` / 独立 `searchbox`、可选中结果时才连 listbox） |
| `CommandPaletteList.vue` | 可滚动结果容器（有结果时才 `role=listbox`） |
| `CommandPaletteItem.vue` | 条目（`role=option` + `data-value` + 状态 `data-*` + 按压） |
| `CommandPaletteGroup.vue` | 分组（`role=group` + `aria-label` + 标题主题目标类） |
| `CommandPaletteFooter.vue` | 底部（默认 Kbd 键盘提示 / 自定义内容） |
| `CommandPaletteEmpty.vue` | 空态（bootstrap 无结果 / 搜索无结果 / 占位高度） |
| `CommandPalette.types.ts` | 七个组件的 Props + Context 类型 + 官方可搜索条目类型别名（**唯一类型来源**） |
| `CommandPalette.context.ts` | `CommandPaletteContext`（公开）+ 目录内 `Surface`/`BusyStartSettle` context |
| `CommandPalette.text.ts` | 仅供根 barrel 的历史 `commandPaletteText` 兼容导出（由 `generated-english` + `formatMessage` 组成；组件文案已走共享 i18n，2026-11-25） |
| `interactionModality.ts` | 键盘/指针交互模态最小实现（输入框焦点环收窄） |
| `useBusyAnnouncement.ts` | 忙碌开始播报一次 + settle 丢弃未播报的忙碌开始（AST-086 FR8） |
| `command-palette-extra.css` | 共享 utils 声明（焦点环 / hover / 按压 overlay），不在组件 spec 内 |
| `index.ts` | 公开导出（对应官方 `CommandPalette/index.ts`）+ 内部 seam |
| `*.fixtures.ts` / `*.test.ts` | 每个组件一份 parity fixtures + vitest 用例 |

## 用法（与官方等价）

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {
  CommandPalette,
  CommandPaletteInput,
  CommandPaletteFooter,
} from '@syntrofic/core/CommandPalette';
import {createStaticSource} from '@syntrofic/core/Typeahead';

const isOpen = ref(false);
const value = ref('');
const source = createStaticSource([
  {id: 'home', label: 'Go home'},
  {id: 'settings', label: 'Settings'},
  {id: 'new', label: 'New file', auxiliaryData: {group: 'Actions'}},
]);
</script>

<template>
  <CommandPalette
    :is-open="isOpen"
    :search-source="source"
    label="Command palette"
    @open-change="isOpen = $event"
    @value-change="value = $event"
  />
</template>
```

### API 映射（ADR-5）

| 官方（React） | Vue 版 |
| --- | --- |
| `isOpen` + `onOpenChange` | `isOpen` prop + `@open-change` / `v-model:is-open`（`update:isOpen`） |
| `value` + `onValueChange` | `value` prop + `@value-change` / `v-model:value`（`update:value`） |
| `searchSource: SearchSource` | 同名 prop（对象：`search` / `bootstrap` / `cancel?`；静态列表用 `createStaticSource`） |
| `input` / `footer`（ReactNode） | 同名插槽 `#input` / `#footer`；同名 prop 字符串回退 |
| `renderItem(item, isSelected)` | 同名函数 prop，或作用域插槽 `#item="{item, isSelected}"`（插槽优先） |
| `emptySearchText` / `emptyBootstrapText` | 同名 prop（字符串 / VNode / 组件），默认英文文案同官方 en fallback |
| `children` / `className` / `style` / `xstyle` / `data-*` / `aria-*` | Vue 插槽与 attrs 透传（`xstyle` 合并内联样式） |
| `ref` | `defineExpose({el, selectableItems, search})`（根 Dialog 元素 + 调试面） |
| `useCommandPaletteContext()` | 同名导出（Vue `inject`；CommandPalette 外返回 `null`） |

## 行为要点

- **键盘**：`ArrowDown/ArrowUp/PageUp/PageDown/Tab` 委托已移植的 `useCombobox`（Selector）；
  `Enter` 选中高亮项并关闭；`Home/End/空格` 保持原生输入行为；`Escape` 模态交给 Dialog
  的共享关闭栈，内联预览本地关闭。
- **搜索**：按键立即更新乐观搜索词；异步结果经版本号校验后与已提交查询一起提交；
  非 bootstrap 查询在结果到达前用上一批结果做客户端收窄（官方同）。
- **分组**：`auxiliaryData.group` 按组首次出现顺序渲染，未分组条目排最后；扁平可选列表
  （`selectableItems`）与 DOM 顺序严格一致，`useCombobox` 按索引导航。
- **aria**：输入 `role=combobox` + `aria-expanded` 恒布尔 + 有结果时 `aria-controls`
  指向 listbox + `aria-activedescendant` 指向高亮 option；List 仅在存在可选结果时输出
  `role=listbox` / `aria-label`；Item 输出 `role=option` / `aria-selected` /
  `aria-disabled` / `data-value`，主题状态为 `data-highlighted` / `data-selected` /
  `data-disabled`（值 = 状态名，与官方 `themeProps` 一致）。
- **a11y 播报**：结果数走共享 polite 通道；空态按**渲染文本**播报；忙碌开始由输入框
  播报一次，结果提交前 settle 丢弃尚未播报的忙碌开始。
- **复用**：外壳复用 `Dialog`（关闭栈 / Escape / 焦点包含与返回 / 滚动锁）与 `Layout`
  家族；Footer 复用 `Kbd`；输入复用 `Icon` / `Spinner`。官方 `CommandPaletteList` 是
  普通滚动 div、空态是裸文本，**不是** `ScrollableArea` / `Text`——为保持 DOM 契约不套用。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

详见 `docs/parity/CommandPalette*.md`。摘要：

1. React 并发特性（`useTransition` / `useOptimistic`）以「乐观 ref + 版本号」等价实现。
2. 键盘高亮滚动用 `scrollIntoView`（官方共享测量 `useHighlightedOptionScroll` 未公开移植）。
3. 模态内 live region 路由（AST-086 FR14）未移植：播报走页面级 polite 通道。
4. 输入框焦点环用目录内最小交互模态跟踪（官方完整版还跟踪文本输入状态）。
5. Dialog 的 `LayoutContainerContext` 在 Vue Dialog 中仍是私有 key；CommandPalette 在
   子树内补 `provide(LayoutContainerContext, 'dialog')` 以对齐 `data-container="dialog"`。
6. i18n 子系统**已移植并接线**（2026-11-25）：各子组件用 `useComponentTranslator` + `registerEnglishFallback(generated-english/CommandPalette*)`；旧本地英文表已删除（根 barrel 的 `commandPaletteText` 兼容导出改由 `CommandPalette.text.ts` 提供）
   主题级 message 的能力暂缺）。

## 一致性

# CommandPalette 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPalette.tsx`（747 行）+ `CommandPalette.doc.mjs`（371 行）+ `CommandPaletteContext.ts` / `busyStartSettle.ts`
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPalette.vue`（+ 同目录 6 个子组件）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（附下方已登记偏差）**

## 覆盖

- `parity:dom`：7 个组件单元共 **37 fixtures** 全 ✅（本组件 8 条）；
  覆盖 inline / modal / 打开 / 关闭 / 自定义空态文案 / label / 数字与字符串宽高 / aria-label / className。
- `parity:css`：`CommandPalette` 目录聚合 15 个 style key（empty/footer/hint/group/heading/
  wrapper/icon/end/spinner/input/item/itemHighlighted/itemDisabled/itemSelected/list）
  全部 ✅（spec: `docs/specs/css/CommandPalette.json`）。
- 行为：`CommandPalette.test.ts` 23 例（bootstrap / 过滤 / 分组顺序 / listbox 连线 /
  无结果空态 / bootstrap 空态 / 自定义空态文案 / 方向键高亮 / PageUp/PageDown /
  Enter 选中 / 无高亮 Enter 空操作 / inline Escape / Home/End/空格原生 / 点击选中 /
  hover 高亮 / 受控值高亮（含官方分组索引语义）/ renderItem / item 作用域插槽）；
  全家桶 vitest 共 **55 例全通过**。

## 已登记偏差

1. **React 并发特性等价实现**：官方 `useTransition` / `useOptimistic` 用「乐观搜索词 +
   乐观结果 + 版本号」实现；语义（按键即时反馈、结果与查询原子提交、关闭使在途搜索失效）
   一致，但没有 React 的调度优先级 / pending 过渡。影响：无（仅调度细节）。
2. **键盘高亮滚动**：官方由 `useCombobox` 内部 `useHighlightedOptionScroll` 统一滚动；
   Vue 版 Selector 的 `useCombobox` 未包含滚动（其 parity 文档已登记），CommandPalette
   在此用 `watch(highlightedIndex)` + `scrollIntoView({block:'nearest'})` 补上单一
   scroll owner（hover 不滚动）；**TEMP-PENDING（W10-A05：`composables/scrollOwnerRegistry` 已落地，本组件待接线）**。
3. **模态内播报路由（AST-086 FR14）**：官方 `useBusyAnnouncement` / `useAnnounce` 在
   原生模态内写该 `<dialog>` 自己的 live region；Vue 版统一走页面级 polite 通道
   （`composables/useAnnounce` 缺模态路由，G12）。影响：模态内读屏播报位置与官方
   实现不同，内容与时机一致。
4. **Layout 容器名 provider**：官方 Dialog 通过 `LayoutContainerContext` 让子树 Layout
   输出 `data-container="dialog"`。Vue Dialog 目前提供的是 `Dialog.context.ts` 的私有
   同义 key（与 `Layout/contexts.ts` 的公开 key 不是同一 Symbol），因此 CommandPalette
   在子树内补 `provide(LayoutContainerContext, 'dialog')`，保证 DOM 与官方逐字符一致。
   影响：仅本组件子树；未修改 Dialog/Layout（超出写入范围）。
5. **受控值高亮的分组索引**：官方 `runSearch` 用**原始结果顺序**的 `items.findIndex`
   设置 combobox 索引，而 combobox 索引对应分组后的扁平顺序；分组存在时两者可能错位。
   本移植逐项对齐官方实现（不「修正」），并由单测固定该行为。
6. **软键盘（TEMP-PENDING，W10-A04）**
   `keyboardLayoutGuide` / `useMobileKeyboard`，见 `docs/parity/composables.md` §4）。
   CommandPalette 的 Dialog/Layer 是 fills-viewport 浮层，官方不走 anchored Layer 的
   keyboard cap；移动端输入聚焦的 reveal 依赖尚未移植的触摸焦点路由
   （`claimTapFocus`/`refuseFocusReveal` 消费接线），因此本组件暂未接线。
   影响：移动端软键盘弹起时命令面板输入可能被键盘遮挡；桌面/SSR 无影响。
6. **内容型 prop 的 Vue 形态**：`input` / `footer` / `renderItem` / `empty*Text` 官方是
   ReactNode；Vue 用同名插槽 + 同名 prop 回退（`renderItem` 保留函数 prop 并增加
   `#item` 作用域插槽）。`input` / `footer` 无法作为 JSON fixtures 传入 parity，
   由单测覆盖。
7. **未引入 ScrollableArea / Text**：官方 List 是 `overflow-y:auto` 的普通 div、Empty 是
   裸文本节点；引入二者会产生官方不存在的包裹元素/稳定类，破坏 DOM 契约（parity:dom
   逐节点比较）。故按官方实现，不套用这两个组件。
8. **i18n 已接线（2026-11-25，W10-A02）**：四个子组件各自
   `useComponentTranslator` + `registerEnglishFallback(generated-english/CommandPalette*)`
   （label / emptySearch / emptyBootstrap / resultCount / input.* / loading / list.label /
   footer.*）；本地英文表删除。根 barrel 历史导出的 `commandPaletteText` 改为
   `CommandPalette.text.ts`（由 generated-english + `formatMessage` 组成，无重复文案）。

## 验收命令与结果

```bash
node_modules/.bin/vitest run packages/core/src/components/CommandPalette
#   → Test Files 7 passed / Tests 55 passed

node scripts/parity/parity-dom.mjs CommandPalette CommandPaletteInput CommandPaletteList \
  CommandPaletteItem CommandPaletteGroup CommandPaletteFooter CommandPaletteEmpty
#   → fixtures ✅ 37 / ❌ 0 · 组件 7/7 通过

node scripts/parity/parity-css.mjs CommandPalette
#   → keys 15 · ✅ 15 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node scripts/audit-contract.mjs
#   → CommandPalette：29 文件 · 8 fixtures · ✅

# 类型检查（并行期全量 vue-tsc 可能受其它代理未完成文件影响）：
node_modules/.bin/vue-tsc --noEmit -p <仅包含 CommandPalette 的 tsconfig>
#   → exit 0（被依赖的 Dialog/Layout/Selector/Typeahead 一并编译通过）
```

## 未覆盖 / 后续

- 模态路径的客户端交互（`showModal()` / 焦点包含 / 滚动锁 / Escape 关闭栈 / 遮罩点击）
  由 `Dialog` 自身测试与 parity 覆盖；本组件只在其上组合，未重复测试（jsdom 对模态
  支持有限）。
- `#input` / `#footer` 自定义插槽内容的 parity:dom（fixtures 只有 props + 默认插槽）、
  `empty*Text` 传入 VNode/组件的播报内容：由单测与人工验收覆盖。
- 视觉一致性（`parity:visual`）未运行。

## P4 接线（2026-11-25，w14-wiring）

- 删除 `CommandPalette.i18n.ts`；`CommandPalette/CommandPaletteFoo` 各组件改用共享 i18n；
  `commandPaletteText` 兼容导出保留（根 barrel 仍导出该名字，属 Vue 版额外公开面）。
  CommandPalette 家族 55 例通过。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。