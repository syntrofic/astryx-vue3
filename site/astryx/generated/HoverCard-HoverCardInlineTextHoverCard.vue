<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHoverCard, SStack, SText } from '../../../src'

</script>

<template>
  <SText type="body">The component uses a <SHoverCard label="Preview" side="top">  <template #trigger>    focus trap  </template>  <template #default>    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" style="max-width: 200px">      <SText type="label">Focus trap</SText>      <SText type="body" color="secondary">A pattern that keeps keyboard focus inside a container, preventing it from moving to elements outside. Used in dialogs and modals to ensure accessibility.</SText>    </SStack>  </template></SHoverCard> to keep keyboard navigation inside the <SHoverCard label="Preview" side="top">  <template #trigger>    modal dialog  </template>  <template #default>    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)" style="max-width: 200px">      <SText type="label">Modal dialog</SText>      <SText type="body" color="secondary">An overlay that blocks interaction with the rest of the page until the user responds. Uses the native HTML dialog element for built-in accessibility and backdrop support.</SText>    </SStack>  </template></SHoverCard>.</SText>
</template>
