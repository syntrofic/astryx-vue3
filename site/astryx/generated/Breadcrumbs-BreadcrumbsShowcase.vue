<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBreadcrumbItem, SBreadcrumbs } from '../../../src'

</script>

<template>
  <SBreadcrumbs>
    <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
    <SBreadcrumbItem href="/projects">Projects</SBreadcrumbItem>
    <SBreadcrumbItem :current="true">My Project</SBreadcrumbItem>
  </SBreadcrumbs>
</template>
