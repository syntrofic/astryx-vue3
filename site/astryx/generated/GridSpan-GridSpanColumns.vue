<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SGridSpan, SText } from '../../../src'

</script>

<template>
  <SGrid :columns="3" gap="var(--sy-astryx-spacing-3)" :width="400" max-width="100%">
    <SGridSpan :columns="2">
      <SCard :height="80">
        <SText type="body" color="secondary">Spans 2 columns</SText>
      </SCard>
    </SGridSpan>
    <SCard :height="80">
      <SText type="body" color="secondary">1 col</SText>
    </SCard>
    <SCard :height="80">
      <SText type="body" color="secondary">1 col</SText>
    </SCard>
    <SGridSpan :columns="2">
      <SCard :height="80">
        <SText type="body" color="secondary">Spans 2 columns</SText>
      </SCard>
    </SGridSpan>
  </SGrid>
</template>
