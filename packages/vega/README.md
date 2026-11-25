# Syntrofic Vega

`@syntrofic/vega` 在 Vue 中渲染 Vega 和 Vega-Lite 规范。组件根据 `spec.$schema` 选择直接解析或先编译成 Vega。

```vue
<script setup lang="ts">
import {VegaChart, buildVegaLiteConfig, type AnySpec} from '@syntrofic/vega';
import {useTheme} from '@syntrofic/core/theme';
import {computed} from 'vue';

const {token} = useTheme();
const compileOptions = computed(() => ({config: buildVegaLiteConfig(token)}));
const spec: AnySpec = {
  $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
  mark: 'bar',
  data: {values: [{quarter: 'Q1', revenue: 28}, {quarter: 'Q2', revenue: 55}]},
  encoding: {
    x: {field: 'quarter', type: 'nominal'},
    y: {field: 'revenue', type: 'quantitative'},
  },
};
</script>

<template><VegaChart :spec="spec" :compile-options="compileOptions" /></template>
```

规范、编译选项、解析选项和 View 选项按值比较。Vue 响应式对象的就地变动可重建 View，函数、加载器和日志器实例按引用比较。等值对象、初始化数据和回调更新会保留现有 View。`data` 在创建 View 时填充已有命名数据集，持续更新可通过 `onReady` 获得 Vega View 后进行。`onError` 接收规范、编译和渲染错误，已创建的 View 在替换或卸载时统一清理。`containerRef` 可直接接收容器 DOM，也可通过组件模板 ref 的 `el` 读取。

### 外部来源的规范

Vega 规范可以执行表达式和请求数据。固定版的外部来源配置通过 `parseOptions.ast` 保留表达式树，并通过 `viewOptions.expr` 传入 Vega 解释器、通过 `viewOptions.loader` 限制数据加载。应用的内容安全策略也应禁用 `unsafe-eval`。

运行时版本沿用固定版 Astryx 的 Vega 6.4.0、Vega-Lite 6.5.0 和 Vega Util 2.1.3。
