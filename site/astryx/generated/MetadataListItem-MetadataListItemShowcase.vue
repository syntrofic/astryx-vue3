<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SLink, SMetadataList, SMetadataListItem } from '../../../src'

</script>

<template>
  <SMetadataList title="Project Details">
    <SMetadataListItem label="Name">Design System v2</SMetadataListItem>
    <SMetadataListItem label="Status">
      <SBadge label="Active" tone="green" />
    </SMetadataListItem>
    <SMetadataListItem label="Owner">
      <SLink href="#">Alice Johnson</SLink>
    </SMetadataListItem>
    <SMetadataListItem label="Created">January 15, 2025</SMetadataListItem>
    <SMetadataListItem label="Priority">
      <SBadge label="High" tone="red" />
    </SMetadataListItem>
    <SMetadataListItem label="Repository">
      <SLink href="#">github.com/org/design-system</SLink>
    </SMetadataListItem>
  </SMetadataList>
</template>
