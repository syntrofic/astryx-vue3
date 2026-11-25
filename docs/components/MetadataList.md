# Metadata List

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Table & List / MetadataList · 官方源码 `MetadataList`（614 行）

Container for metadata items with column layout, orientation, and collapse support.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Metadata items (MetadataListItem components). |
| `columns` | `'multi' \| 'single' \| number` |  | `'single'` | Column layout mode. |
| `label` | `{ position?: 'start' \| 'top', width?: number \| string }` |  | `{ position: 'start' } (vertical single-column) / { position: 'top' } (multi-column or horizontal)` | Label display configuration. position controls label placement, width sets a custom label column width. Defaults to { position: 'top' } for multi-column layouts. Position is ignored in horizontal mode, which always uses { position: 'top' }. |
| `maxNumOfItems` | `number` |  | `` | Maximum items to show before collapsing with a show more/less toggle. |
| `orientation` | `'vertical' \| 'horizontal'` |  | `'vertical'` | Layout orientation. Horizontal mode flows items in a row with flex-wrap. |
| `title` | `ReactNode` |  | `` | Optional title or heading above the list. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization. Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling; className is provided for integration with non-StyleX systems. |
| `style` | `CSSProperties` |  | `` | Inline styles for the root element. Prefer xstyle for styling; inline styles bypass StyleX optimization. |

**关键词**：`metadata`、`description`、`definition`、`keyvalue`、`properties`、`details`、`attributes`、`summary`、`descriptionlist`、`descriptions`

## Vue 用法

# MetadataList / MetadataListItem — Vue 3 移植

## 官方来源

- `.reference/node_modules/@astryxdesign/core/src/MetadataList/MetadataList.tsx`（341 行）
- `.../MetadataListItem.tsx`（227 行）
- `.../MetadataListContext.tsx`（30 行）
- `.../index.ts`、`MetadataList.doc.mjs`、`MetadataListItem.doc.mjs`

官方版本：`@astryxdesign/core@0.7.17`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `MetadataList.vue` | `<dl>` 容器：列布局、label 位置/宽度、折叠、title、上下文提供者 |
| `MetadataListItem.vue` | `<dt>/<dd>` 条目；布局由父级上下文决定（inline / stacked） |
| `MetadataList.types.ts` | `MetadataListColumns`、`MetadataListProps` |
| `MetadataListItem.types.ts` | `MetadataListItemProps` |
| `MetadataList.context.ts` | 父 → 子配置通道（`MetadataListContextKey`）与类型 |
| `MetadataList.render.ts` | `isRenderable` / `collectChildren` / `NodeContent`（ReactNode ↔ Vue 插槽桥接） |
| `MetadataList.fixtures.ts` | parity fixtures（20 条） |
| `MetadataListItem.fixtures.ts` | parity fixtures（6 条） |
| `MetadataList.test.ts` | vitest（SSR + 变体 + 折叠行为 + 上下文布局） |
| `index.ts` | 组件与类型导出 |

## API 映射

| 官方 | Vue 3 |
| --- | --- |
| `children: ReactNode` | 默认插槽 |
| `title: ReactNode` | `title` prop（文本 / VNode / 组件）+ `#title` 插槽（插槽优先） |
| `columns` / `label` / `maxNumOfItems` / `orientation` | 同名同类型 |
| `className` / `style` / `data-testid` / 原生属性 | attrs 透传到根元素（ADR-5） |
| `xstyle: StyleXStyles` | 普通 CSS 属性对象/数组，合并进内联样式 |
| `MetadataListItem.children` | 默认插槽 |
| `MetadataListItem.icon: ReactNode` | `icon` prop（文本 / VNode / 组件）+ `#icon` 插槽（插槽优先） |
| `MetadataListItem.ref` | `defineExpose({el})` |

## 语义 / DOM 契约

- 根：`<div class="astryx-metadata-list" data-columns="single|multi|<n>" data-orientation="vertical|horizontal">`
  （`themeProps('metadata-list', {columns, orientation})`；`columns` 数字输出为字符串）。
- 列表：`<dl id="…">`，布局类由「列数 × label.position」决定：
  `--single` / `--multi` / `--stacked-single` / `--stacked-multi` / `--horizontal`。
- 固定列数（`columns > 1`）或自定义 `label.width` 是运行时值：按 ADR-4 镜像官方
  StyleX 动态样式形态 —— `<dl>` 内联 CSS 变量
  `--astryx-metadata-list-grid-template-columns` + 类规则
  `grid-template-columns: var(...)`。
- 折叠：`<button type="button" aria-controls="<dl id>" aria-expanded="false|true">Show more|Show less</button>`；
  `orientation="horizontal"` 时忽略 `maxNumOfItems`（官方语义）。
- 条目：inline 布局输出 `<dt class="astryx-metadata-list-item">` + 无稳定类的 `<dd>`；
  stacked 布局（label.position='top' 或父级 horizontal）输出
  `<div class="astryx-metadata-list-item">` 包裹 `<dt>/<dd>`。
- `data-testid` 落点与官方一致：inline → `dt` 为 `<testid>-label`、`dd` 为 `<testid>-value`；
  stacked → 包裹 `div`。

## 已登记偏差

见 `docs/parity/MetadataList.md` 与 `docs/parity/MetadataListItem.md`。摘要：

1. `title`/`icon`/`children` 的 ReactNode → prop + 插槽（Vue 惯用法，文本结果一致）。
2. show more/less 文案已接线共享 i18n（2026-11-25，`@astryx.metadataList.showMore/showLess`）。
3. `xstyle` 为普通 CSS 对象（ADR-5 全局偏差）。

## 示例

```vue
<script setup lang="ts">
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
</script>

<template>
  <MetadataList :columns="2" title="Details" :max-num-of-items="4">
    <MetadataListItem label="Name">Ada Lovelace</MetadataListItem>
    <MetadataListItem label="Status">Active</MetadataListItem>
  </MetadataList>
</template>
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/MetadataList
node scripts/parity/parity-dom.mjs MetadataList MetadataListItem
node scripts/parity/parity-css.mjs MetadataList
```

## 一致性

# MetadataList 一致性报告

- 官方来源：`packages/core/src/MetadataList/MetadataList.tsx`（341 行）+ `MetadataListContext.tsx`（30 行）+ `MetadataList.doc.mjs`
- Vue 实现：`packages/core/src/components/MetadataList/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`MetadataList.fixtures.ts` 20 条：默认 / columns（single、multi、数字 1/2/3）/
  label position top / label width（number、CSS 字符串）/ 数字列 + label start（side-by-side 多列）/
  multi + label start / orientation horizontal（含 columns、maxNumOfItems 被忽略）/ title（文本、空字符串、数字 0）/
  maxNumOfItems（折叠、未超出）/ data-testid / title + 折叠组合。
- 验收命令与结果（本轮）：
  - `node scripts/parity/parity-dom.mjs MetadataList MetadataListItem` → fixtures 26/26 ✅
  - `node scripts/parity/parity-css.mjs MetadataList` → keys 16 · ✅ 15 · ⚠️ 1（ADR-4 已批准）· ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/MetadataList/` → 17/17 ✅

- 类型检查：`node_modules/.bin/vue-tsc --noEmit -p packages/core/tsconfig.json` → MetadataList /
  MetadataListItem 0 错误（全量仍有其它并行代理未完成文件的错误，非本人范围）。
- 契约审计：`node scripts/audit-contract.mjs` → MetadataList ✅（无阻塞/提醒）。

## DOM 一致性

```html
<div class="astryx-metadata-list" data-columns="single" data-orientation="vertical">
  <div class="astryx-metadata-list__title">Details</div>
  <dl id="…" class="astryx-metadata-list__dl astryx-metadata-list__dl--single">
    <dt class="astryx-metadata-list-item astryx-metadata-list-item__label">Name</dt>
    <dd class="astryx-metadata-list-item__value">Ada</dd>
  </dl>
  <button type="button" aria-controls="…" aria-expanded="false"
          class="astryx-metadata-list__toggle">Show more</button>
</div>
```

- 根元素 `data-columns` 逐字符对齐（`themeProps('metadata-list', {columns: String(columns), orientation})`；
  默认 `single` / `vertical` 也输出）✅
- `<dl>` / `<dt>` / `<dd>` 语义结构、`aria-controls` 指向 `<dl id>`、`aria-expanded` 布尔字符串 ✅
- 折叠切片使用官方 `Children.toArray` 语义（Vue 侧在 VNode 层 collect/slice）✅
- `title` 为 `isRenderable`（`0` 渲染、`''`/null/布尔不渲染）✅
- 稳定类只出现在根与 `MetadataListItem` 的 `dt`/包裹 `div`；内部类严格为
  `astryx-metadata-list__*` / `astryx-metadata-list-item__*`（不参与 parity）✅

## 样式映射

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `styles.root` | `.astryx-metadata-list` | `display:flex; flex-direction:column` |
| `styles.title` | `.astryx-metadata-list__title` | `margin-bottom: var(--spacing-3)` |
| `styles.dl` | `.astryx-metadata-list__dl` | `margin:0; padding:0` |
| `styles.gridSingle` | `.astryx-metadata-list__dl--single` | grid + `auto minmax(0,1fr)` + baseline |
| `styles.gridMulti` | `…--multi` | grid + `repeat(auto-fill, minmax(280px, 1fr))` |
| `styles.gridStackedSingle` | `…--stacked-single` | grid + `1fr` |
| `styles.gridStackedMulti` | `…--stacked-multi` | 同 gridMulti |
| `styles.horizontal` | `…--horizontal` | flex row + wrap |
| `dynamicStyles.gridTemplate` | `…--template` | `grid-template-columns: var(--astryx-metadata-list-grid-template-columns)` + 内联变量 |
| `styles.toggleButton` | `.astryx-metadata-list__toggle` | 14 条声明逐条照抄（含 `:is(:disabled,[aria-disabled="true"])` cursor） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `title` 的 ReactNode → `title` prop + `#title` 插槽 | Vue 惯用法（ADR-5） | 文本渲染结果一致；任意节点用插槽 |
| `children` → 默认插槽；`maxNumOfItems` 在 VNode 层切片 | Vue 无 `Children.toArray` | 行为一致（需 MetadataListItem 子节点） |
| 折叠按钮文案 `Show more` / `Show less` | ✅ 已接线共享 i18n（2026-11-25，`@astryx.metadataList.showMore/showLess` + `generated-english/MetadataList`） | 与官方英文目录逐字一致；Provider 切换 locale 时随 translator 生效 |
| `columns` 数字经 `String()` 反射 | 契约 §3.14 | 与官方字符串化一致 |
| `xstyle` 接受普通 CSS 对象；调用方 class/style 经 attrs 合并 | ADR-5 / ADR-1 | 语义等价 |

## L3 ⚠️ 说明

`gridTemplate` entry：官方是 StyleX 动态样式函数（`gridTemplateColumns` 运行时值），Vue 版按
ADR-4 的已批准形态「内联 CSS 变量 + 类规则」实现；parity:css 判定为已批准模式。

## 未覆盖 / 后续

- `MetadataList` 与 `MetadataListItem` 组合后的 **stacked / side-by-side 上下文布局** 无法由
  parity fixtures 表达（fixtures 的元素 schema 只能渲染原生元素，不能渲染 Vue 组件），由
  `MetadataList.test.ts` 的 mount 用例覆盖（stacked 包裹 div、horizontal 强制 stacked、icon 槽、xstyle）。
- `title` / `icon` 传 VNode / 组件（非文本）的 SSR 形态由 `NodeContent` 覆盖，未进入 parity fixtures
  （fixtures 禁止非 JSON 可序列化值）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。