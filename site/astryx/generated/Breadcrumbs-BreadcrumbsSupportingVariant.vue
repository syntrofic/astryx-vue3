<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBreadcrumbItem, SBreadcrumbs, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Default</SText>
      <SBreadcrumbs label="Default breadcrumb">
        <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
        <SBreadcrumbItem href="/projects">Projects</SBreadcrumbItem>
        <SBreadcrumbItem :current="true">My Project</SBreadcrumbItem>
      </SBreadcrumbs>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Supporting</SText>
      <SBreadcrumbs label="Supporting breadcrumb" variant="supporting">
        <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
        <SBreadcrumbItem href="/projects">Projects</SBreadcrumbItem>
        <SBreadcrumbItem :current="true">My Project</SBreadcrumbItem>
      </SBreadcrumbs>
    </SStack>
  </SStack>
</template>
