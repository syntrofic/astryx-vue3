<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText, STimestamp } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">User-facing formats</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
        <STimestamp value="2026-02-19T17:00:00Z" format="date" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="date_long" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="date_weekday" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="time" color="primary" />
      </SStack>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">System formats (logs and dev tools)</SText>
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)" v-align="center">
        <STimestamp value="2026-02-19T17:00:00Z" format="system_date" type="code" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="system_date_time" type="code" color="primary" />
        <STimestamp value="2026-02-19T17:00:00Z" format="system_time" type="code" color="primary" />
      </SStack>
    </SStack>
  </SStack>
</template>
