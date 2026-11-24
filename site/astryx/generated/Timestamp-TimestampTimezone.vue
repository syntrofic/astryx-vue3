<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText, STimestamp } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">User-facing with timezone</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
        <STimestamp value="2026-02-19T17:00:00Z" format="date_time" :show-time-zone="true" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="time" :show-time-zone="true" color="primary" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">System formats stay machine-readable — never suffixed with a zone</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
        <STimestamp value="2026-02-19T17:00:00Z" format="system_date_time" type="code" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="system_time" type="code" color="primary" />
      </SStack>
    </SStack>
  </SStack>
</template>
