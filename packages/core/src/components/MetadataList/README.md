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
