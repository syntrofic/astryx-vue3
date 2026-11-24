<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<template><div style="display:grid;gap:1rem"><SFieldStatus type="error" message="This field needs attention."/><SFieldStatus type="warning" message="Review this value."/><SFieldStatus type="success" message="Looks good."/></div></template><script setup lang="ts">import { SFieldStatus } from '../../../src'</script>
