<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SChip, SMetadataList, SMetadataListItem, SStack } from '../../../src'

</script>

<template>
  <SMetadataList columns="multi">
    <SMetadataListItem label="Name">MetadataList</SMetadataListItem>
    <SMetadataListItem label="Status">Active</SMetadataListItem>
    <SMetadataListItem label="Owner">Joey</SMetadataListItem>
    <SMetadataListItem label="Created">Jan 15, 2026</SMetadataListItem>
    <SMetadataListItem label="Tags">
      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)">
        <SChip label="component" />
        <SChip label="xds" />
      </SStack>
    </SMetadataListItem>
    <SMetadataListItem label="Priority">Tier 1</SMetadataListItem>
  </SMetadataList>
</template>
