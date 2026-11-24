<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SDropdown, SIcon, SMenuItem } from '../../../src'

</script>

<template>
  <SDropdown label="Actions">
    <SMenuItem label="Edit" description="Modify this item" @select="() =&gt; {}" />
    <SMenuItem label="Duplicate" description="Create a copy" @select="() =&gt; {}" />
    <SMenuItem label="Delete" description="This action cannot be undone" @select="() =&gt; {}" />
    <template #trigger>
      <SButton label="Actions" variant="secondary">
        <template #end><SIcon name="chevronDown" size="sm" /></template>
      </SButton>
    </template>
  </SDropdown>
</template>
