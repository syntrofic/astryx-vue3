# Syntrofic Charts

`@syntrofic/charts` 是 Astryx Charts 配置式图表的 Vue 工作区包。通过 `series` 组合 SVG 或 WebGL 图层。每个 Chart 使用独立的 series 定义，在同一绘图区处理坐标域、分组和堆叠。

```vue
<script setup lang="ts">
import {Chart, ChartAxis, ChartGrid, bar, line} from '@syntrofic/charts';

const rows = [
  {month: 'Jan', revenue: 42, trend: 38},
  {month: 'Feb', revenue: 58, trend: 45},
];
const series = [
  bar('revenue', {label: 'Revenue'}),
  line('trend', {label: 'Trend', dots: true}),
];
</script>

<template>
  <Chart :data="rows" x-key="month" :series="series" title="Monthly revenue" legend tooltip>
    <template #grid><ChartGrid /></template>
    <template #axes><ChartAxis position="bottom" /><ChartAxis position="left" /></template>
  </Chart>
</template>
```

`grid`、`axes` 和 `interactions` 可以用命名插槽或 VNode 属性传入。`containerRef` 可直接接收 Chart 根容器。`ChartTooltip` 支持自定义内容，`streamGL` 通过 `handleRef` 提供 `push()` 和 `clear()`，支持 Vue ref、回调或带 `current` 的引用对象。

样式随工作区 Vue 源码加载。构建包提供 `@syntrofic/charts/charts.css`。
