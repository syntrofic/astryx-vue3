<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SDropdown, SIcon, SMenuItem, SMenuSection, SSeparator, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SDropdown label="Version">
    <SMenuSection label="Version history">
      <SMenuItem icon="arrowDown" label="Restore this version" @select="showToast({&quot;body&quot;:&quot;Demo: this version would be restored here&quot;})" />
      <SMenuItem icon="copy" label="Compare with current" @select="showToast({&quot;body&quot;:&quot;Demo: a comparison with the current version would open here&quot;})" />
    </SMenuSection>
    <SSeparator class="sy-menu__separator" />
    <SMenuSection label="Add to message">
      <SMenuItem icon="externalLink" label="As a link" @select="showToast({&quot;body&quot;:&quot;Demo: a link would be added to your message here&quot;})" />
      <SMenuItem label="As a snippet" @select="showToast({&quot;body&quot;:&quot;Demo: a snippet would be added to your message here&quot;})" />
    </SMenuSection>
    <template #trigger>
      <SButton label="Version" variant="secondary">
        <template #end><SIcon name="chevronDown" size="sm" /></template>
      </SButton>
    </template>
  </SDropdown>
</template>
