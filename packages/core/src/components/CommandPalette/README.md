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
