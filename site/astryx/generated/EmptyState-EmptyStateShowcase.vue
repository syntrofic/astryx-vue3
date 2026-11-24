<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SEmptyState, SIcon, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SEmptyState title="No results found" description="Try adjusting your search or filters to find what you need.">
    <template #media>
      <SIcon name="template:search" size="lg" />
    </template>
    <template #actions>
      <SButton label="Clear filters" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: your filters would be cleared here&quot;})" />
    </template>
  </SEmptyState>
</template>
