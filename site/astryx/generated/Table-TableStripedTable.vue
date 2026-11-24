<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { STable } from '../../../src'

</script>

<template>
  <STable label="Example table" :striped="true" :rows="[{&quot;id&quot;:&quot;1&quot;,&quot;name&quot;:&quot;Alice Johnson&quot;,&quot;email&quot;:&quot;alice@example.com&quot;,&quot;role&quot;:&quot;Engineer&quot;,&quot;age&quot;:30},{&quot;id&quot;:&quot;2&quot;,&quot;name&quot;:&quot;Bob Smith&quot;,&quot;email&quot;:&quot;bob@example.com&quot;,&quot;role&quot;:&quot;Designer&quot;,&quot;age&quot;:25},{&quot;id&quot;:&quot;3&quot;,&quot;name&quot;:&quot;Charlie Brown&quot;,&quot;email&quot;:&quot;charlie@example.com&quot;,&quot;role&quot;:&quot;PM&quot;,&quot;age&quot;:35},{&quot;id&quot;:&quot;4&quot;,&quot;name&quot;:&quot;Diana Prince&quot;,&quot;email&quot;:&quot;diana@example.com&quot;,&quot;role&quot;:&quot;Engineer&quot;,&quot;age&quot;:28},{&quot;id&quot;:&quot;5&quot;,&quot;name&quot;:&quot;Eve Davis&quot;,&quot;email&quot;:&quot;eve@example.com&quot;,&quot;role&quot;:&quot;Designer&quot;,&quot;age&quot;:32}]" :columns="[{ key: &quot;name&quot;, label: &quot;Name&quot;, value: row =&gt; row[&quot;name&quot;] }, { key: &quot;email&quot;, label: &quot;Email&quot;, value: row =&gt; row[&quot;email&quot;], width: &quot;calc((100% - 80px) * 1)&quot; }, { key: &quot;role&quot;, label: &quot;Role&quot;, value: row =&gt; row[&quot;role&quot;] }, { key: &quot;age&quot;, label: &quot;Age&quot;, value: row =&gt; row[&quot;age&quot;], width: &quot;80px&quot; }]" :row-key="row =&gt; row[&quot;id&quot;]" :highlight-on-hover="true" />
</template>
