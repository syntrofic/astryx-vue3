<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SMetadataList, SMetadataListItem } from '../../../src'

</script>

<template>
  <SMetadataList title="Deployment">
    <SMetadataListItem label="Environment">Production</SMetadataListItem>
    <SMetadataListItem label="Status">
      <SBadge label="Healthy" tone="green" />
    </SMetadataListItem>
    <SMetadataListItem label="Version">v2.14.0</SMetadataListItem>
    <SMetadataListItem label="Last deployed">June 12, 2026</SMetadataListItem>
  </SMetadataList>
</template>
