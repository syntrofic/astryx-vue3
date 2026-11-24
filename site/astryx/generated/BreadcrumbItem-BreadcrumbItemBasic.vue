<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBreadcrumbItem, SBreadcrumbs } from '../../../src'

</script>

<template>
  <SBreadcrumbs>
    <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
    <SBreadcrumbItem href="/settings">Settings</SBreadcrumbItem>
    <SBreadcrumbItem :current="true">Profile</SBreadcrumbItem>
  </SBreadcrumbs>
</template>
