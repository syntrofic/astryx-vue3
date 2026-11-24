<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBreadcrumbItem, SBreadcrumbs, SIcon } from '../../../src'

</script>

<template>
  <SBreadcrumbs>
    <SBreadcrumbItem href="/">
      Home
      <template #icon>
        <SIcon name="template:home" size="sm" />
      </template>
    </SBreadcrumbItem>
    <SBreadcrumbItem href="/settings">
      Settings
      <template #icon>
        <SIcon name="template:settings" size="sm" />
      </template>
    </SBreadcrumbItem>
    <SBreadcrumbItem :current="true">Profile</SBreadcrumbItem>
  </SBreadcrumbs>
</template>
