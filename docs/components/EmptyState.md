# Empty State

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Content / EmptyState · 官方源码 `EmptyState`（222 行）

EmptyState shows a placeholder when a content area has no data. Use it for empty lists, zero search results, first-time setups, or cleared inboxes. Always include a title and a next step so the user is not stuck.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | ✅ | `` | Primary message rendered as the configured heading level inside the empty state. |
| `description` | `string` |  | `` | Optional secondary text providing additional context below the title. |
| `icon` | `ReactNode` |  | `` | Optional icon or illustration displayed above the title; rendered as decorative (aria-hidden="true"). |
| `actions` | `ReactNode` |  | `` | Optional action buttons displayed below the description, laid out horizontally by default and stacked vertically when isCompact is true. |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` |  | `3` | Controls only the rendered HTML heading tag (h1-h6) so the title fits the document outline. This is a semantic change for accessibility and does not change the visual size of the title, which stays fixed regardless of level. |
| `isCompact` | `boolean` |  | `false` | Enables the compact variant with reduced spacing for constrained content areas. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`emptystate`、`empty`、`placeholder`、`nodata`、`blank`、`noresults`、`illustration`、`blankslate`

## Vue 用法

# EmptyState（空状态）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/EmptyState/)
> `src/EmptyState/EmptyState.tsx`（214 行）+ `EmptyState.doc.mjs` + `index.ts`
> + `src/hooks/AnnounceRenderedText.tsx`（内部客户端岛）。
> 一致性报告：[`docs/parity/EmptyState.md`](../../../../../docs/parity/EmptyState.md)。

内容区域的空状态占位：可选图标/插图 + 标题 + 可选描述 + 可选操作按钮。

## 文件

| 文件 | 内容 |
| --- | --- |
| `EmptyState.vue` | SFC：模板 + `script setup lang="ts"` + 非 scoped `<style>` |
| `EmptyState.types.ts` | `EmptyStateProps` / `EmptyStateHeadingLevel`（对齐官方 `.d.ts`） |
| `EmptyState.fixtures.ts` | parity:dom 输入，12 条 fixtures |
| `EmptyState.test.ts` | 22 个用例：SSR 结构 / headingLevel / compact / 插槽 / attrs / 播报 / 样式契约 |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `title: string`（必填） | `title` | 渲染为 `headingLevel` 指定的 h1–h6 |
| `description?: string` | `description` | 可选描述；`null`/`undefined`/`''` 不渲染（官方 `isRenderable` 语义） |
| `icon?: ReactNode` | **`#icon` 具名插槽** | 装饰性：包在 `<div aria-hidden="true">` 内，位于文本组之前 |
| `actions?: ReactNode` | **`#actions` 具名插槽** | 操作按钮：包在内部 actions div 内，位于文本组之后；compact 时纵向排列 |
| `headingLevel?: 1..6`（默认 3） | `headingLevel` | 只改标签（h1–h6），不改视觉字号 |
| `isCompact?: boolean`（默认 false） | `isCompact` | 紧凑间距；反射为根/标题/描述的 `data-variant="compact"` |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5） |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | 合并到根元素（ADR-5） |
| `ref?: React.Ref<HTMLDivElement>` | `defineExpose({el})` | 单根组件 |

## DOM 契约（与官方逐字符一致）

```html
<div class="astryx-empty-state" data-variant="compact"> <!-- data-variant 仅 compact -->
  <div aria-hidden="true"><slot name="icon" /></div>       <!-- 仅当提供 icon 槽 -->
  <div class="astryx-empty-state__text-group">            <!-- 官方 AnnounceRenderedText 的 div -->
    <h3 class="astryx-empty-state-title">No results found</h3>
    <div class="astryx-empty-state-description">Try adjusting your filters.</div>
  </div>
  <div class="astryx-empty-state__actions"><slot name="actions" /></div> <!-- 仅当提供 actions 槽 -->
</div>
```

- 根元素 `themeProps('empty-state', {variant})`：`data-variant` 只在 compact 时输出；
- 标题与描述是**主题目标**：稳定类 `astryx-empty-state-title` / `astryx-empty-state-description`，
  同样只在 compact 时输出 `data-variant`；
- 文本组 / actions 在官方只有 StyleX 原子类，Vue 版用内部类 `astryx-empty-state__text-group`
  / `__actions`（parity 归一化忽略）。

## 无障碍（AnnounceRenderedText）

官方用一个内部客户端岛 `AnnounceRenderedText` 包住标题+描述：
服务端只渲染那个 `div`；客户端在内容**出现或变化**时通过常驻 polite live region
**播报一次**，但**页面加载/水合时已存在的内容不播报**（`skipFirstRender`，
spec:AST-086 FR2/FR11）。Vue 版用 `composables/useAnnounce` + `onMounted`/`onUpdated`
等价实现（组件内不产生 live region DOM）。见 parity 文档「已登记偏差」中的简化点。

## 示例

```vue
<script setup lang="ts">
import {EmptyState} from '@syntrofic/core/EmptyState';
</script>

<template>
  <!-- 最小用法 -->
  <EmptyState
    title="No results found"
    description="Try adjusting your search or filters." />

  <!-- 图标 + 描述 + 操作 -->
  <EmptyState title="No messages" description="You're all caught up!">
    <template #icon><Icon icon="inbox" size="lg" /></template>
    <template #actions><Button label="Compose" variant="primary" /></template>
  </EmptyState>

  <!-- 紧凑 + 自定义语义层级 -->
  <EmptyState title="No items" heading-level="2" is-compact />
</template>
```

## 已登记偏差

1. **`icon` / `actions` → 具名插槽**：官方 `ReactNode` props 按 ADR-5 映射为 `#icon` / `#actions`
   插槽。存在性判断用 `$slots.icon` / `$slots.actions`；官方 `isRenderable` 对「空 fragment」
   仍渲染包裹 div 的极端情况无法用 Vue 插槽等价表达，登记为未覆盖。
2. **AnnounceRenderedText 的播报文本读取简化**：官方 `renderedText` 会读 computed display
   判断块级/行内并拼接；Vue 版 `blockText` 按「文本节点 / 元素 textContent / 跳过 aria-hidden」
   简化（对 EmptyState 的标题+描述结构结果相同；复杂插槽内容可能措辞略有差异）。
   官方对「父级是 live container」时跳过首渲染的分支未移植（EmptyState 不处于 live region 内）。
3. **类名**：官方 StyleX 原子类 → 内部可读类（parity 归一化忽略）；稳定契约逐字符一致。
4. **`xstyle`**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **`displayName`**：无 Vue 等价物（`defineOptions({name})` 对等）。

## 未覆盖 / 后续

- `icon` / `actions` 的 parity:dom：fixtures harness 只向两侧传默认插槽作为 children，
  无法表达这两条分支 → 由 `EmptyState.test.ts` 单测覆盖（SSR DOM 逐字符断言）。
- 播报行为（live region 内容、时机、去重）：需真实 AT/浏览器或对 `composables/useAnnounce`
  的模块级断言；本组件单测只验证「组件内不产生 live region DOM」「更新不抛错」。
- L5 视觉：图标尺寸/操作按钮布局、compact 纵向排列在真实浏览器中的表现。
- `isRenderable` 的空 fragment 边界（见偏差 1）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/EmptyState   # 22 passed
node scripts/parity/parity-dom.mjs EmptyState                          # ✅ 12/12 fixtures
node scripts/parity/parity-css.mjs EmptyState                          # keys 9 · ✅ 9 · ❌ 0
```

## 一致性

# EmptyState 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/EmptyState/EmptyState.tsx`（214 行）
  + `EmptyState.doc.mjs` + `index.ts`；无障碍行为源自
  `src/hooks/AnnounceRenderedText.tsx` + `src/hooks/useAnnounceRenderedText.ts`
  （内部客户端岛，服务端只渲染一个 div）
- Vue 实现：`packages/core/src/components/EmptyState/`
  （`EmptyState.vue` / `EmptyState.types.ts` / `EmptyState.fixtures.ts` / `EmptyState.test.ts` /
  `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：fixtures **12** 条；`headingLevel` 1–6 全部值、`isCompact` 两分支、description 有/无、
  组合（compact + description + 自定义层级）、显式默认值。组件单测 22 例
  （SSR 结构 + 标题层级 + compact + icon/actions 插槽 + attrs/xstyle/ref + 播报 + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs EmptyState
#   EmptyState（12 fixtures）→ fixtures ✅ 12 / ❌ 0

node scripts/parity/parity-css.mjs EmptyState
#   keys 9 · ✅ 9 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/EmptyState
#   22 passed
```

## style key 明细（9 个，全部 ✅）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `container`（flex 居中 + gap/padding 令牌） | 8 | ✅ |
| `containerCompact` | 3 | ✅ |
| `title`（margin/字体/字号/行高/颜色） | 6 | ✅ |
| `titleCompact` | 2 | ✅ |
| `description` | 6 | ✅ |
| `descriptionCompact` | 2 | ✅ |
| `textGroup`（flex 列 + max-width 360px） | 4 | ✅ |
| `actions`（flex 行 + gap + margin-top） | 5 | ✅ |
| `actionsCompact`（纵向） | 1 | ✅ |

官方硬编码 `max-width: 360px` 按契约 §3.4 照抄（非令牌）。

## DOM 验证要点

- 根元素 `astryx-empty-state`；`data-variant="compact"` **只在 compact 时输出**（`null` 不反射）——
  标题 `astryx-empty-state-title`、描述 `astryx-empty-state-description` 同样只在 compact 时
  输出 `data-variant`（12 条 fixtures 的 `data-variant` 数量与官方逐字符一致）；
- `headingLevel` 只改变标签（h1–h6），不改变视觉字号（字号由 `--text-large-size` 等固定；
  compact 时用 `--text-label-*` / `--text-supporting-*`）；
- icon 槽：`<div aria-hidden="true">` 装饰性包裹，位于文本组之前；actions 槽：内部 actions div，
  位于文本组之后；
- 文本组 / actions 的官方元素只有 StyleX 原子类（无稳定类）→ Vue 内部类
  `astryx-empty-state__text-group` / `__actions`（parity 归一化忽略）。

## 已登记偏差

1. **`icon` / `actions` → 具名插槽**：官方 `ReactNode` props 按 ADR-5 映射为 `#icon` / `#actions`
   插槽（ADR-5 的 children/ReactNode → slot 规则）。存在性用 `$slots.icon` / `$slots.actions`；
   官方 `isRenderable` 对「空 fragment / 渲染为空的元素」仍渲染包裹 div 的极端情况无法用 Vue
   插槽等价表达 → 未覆盖（见下）。
2. **AnnounceRenderedText 播报实现的简化**：官方 `renderedText` 读取 computed display 判断
   块级/行内并拼接文本、支持 `aria-labelledby` fallback / `exclude` 选择器 / 父级 live container
   跳过首渲染。Vue 版用 `useAnnounce` + `blockText`（文本节点 / 元素 textContent / 跳过
   `aria-hidden`）实现 EmptyState 需要的子集：首屏（页面加载/水合时已存在）不播报，之后
   内容出现/变化礼貌播报一次并去重。对 EmptyState 的标题+描述结构结果相同；复杂插槽内容的
   播报措辞可能略有差异。组件内不产生 live region DOM（共享常驻区域由 `useAnnounce` 管理）。
3. **内部类**：`astryx-empty-state__text-group` / `__actions`（归一化忽略）；稳定契约逐字符一致。
4. **`xstyle` 语义**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **`ref` 转发**：`defineExpose({el})`（单根组件）。
6. **`description` 的空值语义**：官方 `isRenderable` 排除 `null`/`undefined`/布尔/`''`；
   `description` 类型为 string，Vue 版排除 `''` 与 `undefined`（单测覆盖 `''` 不渲染）。

## 未覆盖 / 后续

- **`icon` / `actions` 的 parity:dom**：fixtures harness 只向两侧传默认插槽作为 children，
  无法表达 ReactNode props ↔ 具名插槽的映射 → 这两条分支由 `EmptyState.test.ts` 的 SSR
  DOM 断言覆盖（包裹元素/位置/aria-hidden 逐字符）。
- **播报行为**：live region 的文本、时机、去重需真实 AT/浏览器或对
  `composables/useAnnounce` 的模块级断言；本组件单测只验证「无组件内 live region DOM」与
  「内容更新不抛错、不重复渲染」。
- **L5 视觉**：图标尺寸、操作按钮布局、compact 纵向排列在真实浏览器中的表现。
- **`isRenderable` 的空 fragment 边界**（见偏差 1）。

## 备注（供 Lead / 工具链）

- 本组件是四个组件中唯一 parity:css 全 ✅ 的（无动态值、无 `content` 字面量）。
- 若后续把 `AnnounceRenderedText` 抽成公共 composable（`composables/useAnnounceRenderedText.ts`），
  本组件的 `blockText`/播报逻辑应迁移到共享 `useBusyAnnouncement`（`composables/useBusyAnnouncement.ts` 已落地；G15 代码复用债，无行为差异）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。