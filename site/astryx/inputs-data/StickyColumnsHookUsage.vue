<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { useTableStickyColumns } from '../../../src'; const sticky=useTableStickyColumns({startKeys:['name'],endKeys:['actions']}); const ranges=sticky.ranges(['name','email','role','actions'])</script>
<template><p>Sticky start: {{ranges.start.join(', ')}} · sticky end: {{ranges.end.join(', ')}}</p></template>
