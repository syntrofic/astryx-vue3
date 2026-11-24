<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SEmptyState, SIcon, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SEmptyState title="No results found" description="Try adjusting your search terms or clearing filters to see more results.">
    <template #media>
      <SIcon name="template:search" size="lg" />
    </template>
    <template #actions>
      <SButton label="Go back" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: you would go back to the previous page here&quot;})" />
      <SButton label="Clear filters" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: your filters would be cleared here&quot;})" />
    </template>
  </SEmptyState>
</template>
