<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SMetadataList, SMetadataListItem } from '../../../src'

</script>

<template>
  <SMetadataList :limit="3">
    <SMetadataListItem label="Name">MetadataList</SMetadataListItem>
    <SMetadataListItem label="Status">Active</SMetadataListItem>
    <SMetadataListItem label="Owner">Joey</SMetadataListItem>
    <SMetadataListItem label="Created">Jan 15, 2026</SMetadataListItem>
    <SMetadataListItem label="Updated">Mar 26, 2026</SMetadataListItem>
    <SMetadataListItem label="Priority">Tier 1</SMetadataListItem>
  </SMetadataList>
</template>
