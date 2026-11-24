<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SStack, STable } from '../../../src'

</script>

<template>
  <SCard :width="520" max-width="100%">
    <SStack direction="vertical" padding-block-end="var(--sy-astryx-spacing-3)">
      <SHeading :level="3">Team Members</SHeading>
    </SStack>
    <STable label="Example table" :striped="false" :rows="[{&quot;id&quot;:&quot;1&quot;,&quot;name&quot;:&quot;Alice Johnson&quot;,&quot;role&quot;:&quot;Engineer&quot;,&quot;email&quot;:&quot;alice@example.com&quot;},{&quot;id&quot;:&quot;2&quot;,&quot;name&quot;:&quot;Bob Smith&quot;,&quot;role&quot;:&quot;Designer&quot;,&quot;email&quot;:&quot;bob@example.com&quot;},{&quot;id&quot;:&quot;3&quot;,&quot;name&quot;:&quot;Charlie Brown&quot;,&quot;role&quot;:&quot;PM&quot;,&quot;email&quot;:&quot;charlie@example.com&quot;},{&quot;id&quot;:&quot;4&quot;,&quot;name&quot;:&quot;Diana Prince&quot;,&quot;role&quot;:&quot;Engineer&quot;,&quot;email&quot;:&quot;diana@example.com&quot;}]" :columns="[{ key: &quot;name&quot;, label: &quot;Name&quot;, value: row =&gt; row[&quot;name&quot;], width: &quot;calc((100% - 0px) * 0.25)&quot; }, { key: &quot;role&quot;, label: &quot;Role&quot;, value: row =&gt; row[&quot;role&quot;], width: &quot;calc((100% - 0px) * 0.25)&quot; }, { key: &quot;email&quot;, label: &quot;Email&quot;, value: row =&gt; row[&quot;email&quot;], width: &quot;calc((100% - 0px) * 0.5)&quot; }]" :row-key="row =&gt; row[&quot;id&quot;]" :highlight-on-hover="true" />
  </SCard>
</template>
