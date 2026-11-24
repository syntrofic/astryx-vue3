<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SGrid, SGridSpan, SText } from '../../../src'

</script>

<template>
  <SGrid :columns="4" gap="var(--sy-astryx-spacing-4)" width="100%" style="max-width: 500px">
    <SGridSpan :columns="2" :rows="2">
      <SCard>
        <SText type="label" display="block">Weekly Traffic</SText>
        <SText type="supporting" display="block">Page views and unique visitors over the last 7 days</SText>
      </SCard>
    </SGridSpan>
    <SCard>
      <SText type="supporting" display="block">Revenue</SText>
      <SText type="label" display="block">$48,290</SText>
    </SCard>
    <SCard>
      <SText type="supporting" display="block">Active Users</SText>
      <SText type="label" display="block">12,841</SText>
    </SCard>
    <SCard>
      <SText type="supporting" display="block">Conversion</SText>
      <SText type="label" display="block">3.2%</SText>
    </SCard>
    <SCard>
      <SText type="supporting" display="block">Avg Response</SText>
      <SText type="label" display="block">245ms</SText>
    </SCard>
    <SGridSpan columns="full">
      <SCard>
        <SText type="label" display="block">Recent Activity</SText>
        <SText type="supporting" display="block">Latest events across all projects</SText>
      </SCard>
    </SGridSpan>
  </SGrid>
</template>
