<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { useTableRowsVirtualization } from '../../../src'; const {geometry}=useTableRowsVirtualization({rowHeight:44,initialViewportHeight:440,overscan:4})</script>
<template><p>Estimated {{geometry?.rowHeight}}px rows in a {{geometry?.initialViewportHeight}}px viewport.</p></template>
