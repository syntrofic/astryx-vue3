<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SGridSpan, SText } from '../../../src'

</script>

<template>
  <SGrid :columns="4" gap="var(--sy-astryx-spacing-3)" :width="400" max-width="100%">
    <SGridSpan :columns="3">
      <SCard :height="80">
        <SText type="body" color="secondary">Spans 3 columns</SText>
      </SCard>
    </SGridSpan>
    <SCard :height="80">
      <SText type="body" color="secondary">1 col</SText>
    </SCard>
    <SGridSpan :rows="2">
      <SCard>
        <SText type="body" color="secondary">1 col</SText>
      </SCard>
    </SGridSpan>
    <SGridSpan :columns="3">
      <SCard :height="80">
        <SText type="body" color="secondary">Full-width row</SText>
      </SCard>
    </SGridSpan>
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
