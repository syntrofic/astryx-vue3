<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SDropdown, SIcon } from '../../../src'

</script>

<template>
  <SDropdown label="Actions" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Edit&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Duplicate&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;label&quot;:&quot;Delete&quot;}]">
    <template #trigger>
      <SButton label="Actions" variant="secondary">
        <template #end><SIcon name="chevronDown" size="sm" /></template>
      </SButton>
    </template>
  </SDropdown>
</template>
