<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { useTableColumnsVirtualization } from '../../../src'; const {columnGeometry}=useTableColumnsVirtualization({initialViewportWidth:720,overscan:2})</script>
<template><p>Column viewport: {{columnGeometry?.initialViewportWidth}}px; overscan {{columnGeometry?.overscan}} columns.</p></template>
