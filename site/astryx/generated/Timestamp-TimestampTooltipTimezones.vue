<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText, STimestamp } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Local + UTC — hover to compare</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="relative" color="primary" :tooltip-entries="[{&quot;format&quot;:&quot;date_time&quot;,&quot;label&quot;:&quot;Local&quot;},{&quot;timezoneID&quot;:&quot;UTC&quot;,&quot;format&quot;:&quot;date_time&quot;,&quot;label&quot;:&quot;UTC&quot;}]" />
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Incident origin zone alongside the reader&rsquo;s</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="primary" :tooltip-entries="[{&quot;format&quot;:&quot;date_time&quot;,&quot;label&quot;:&quot;Local&quot;},{&quot;timezoneID&quot;:&quot;America/Los_Angeles&quot;,&quot;format&quot;:&quot;date_time&quot;,&quot;label&quot;:&quot;Origin&quot;}]" />
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Friendly line plus a machine-precise line</SText>
      <STimestamp value="2026-02-19T17:00:00Z" format="date_time" color="primary" :tooltip-entries="[{&quot;format&quot;:&quot;full&quot;},{&quot;format&quot;:&quot;system_date_time&quot;,&quot;label&quot;:&quot;ISO&quot;}]" />
    </SStack>
  </SStack>
</template>
