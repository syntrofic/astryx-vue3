<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBreadcrumbItem, SBreadcrumbs, SIcon, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">With start icon</SText>
      <SBreadcrumbs label="Breadcrumb with a start icon">
        <SBreadcrumbItem href="/">
          Home
          <template #icon>
            <SIcon name="template:home" size="sm" />
          </template>
        </SBreadcrumbItem>
        <SBreadcrumbItem href="/docs">Docs</SBreadcrumbItem>
        <SBreadcrumbItem :current="true">Components</SBreadcrumbItem>
      </SBreadcrumbs>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">As current page (non-link)</SText>
      <SBreadcrumbs label="Breadcrumb ending on the current page">
        <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
        <SBreadcrumbItem href="/settings">Settings</SBreadcrumbItem>
        <SBreadcrumbItem :current="true">Profile</SBreadcrumbItem>
      </SBreadcrumbs>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">Supporting variant</SText>
      <SBreadcrumbs label="Supporting breadcrumb" variant="supporting">
        <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
        <SBreadcrumbItem href="/admin">Admin</SBreadcrumbItem>
        <SBreadcrumbItem href="/admin/users">Users</SBreadcrumbItem>
        <SBreadcrumbItem :current="true">Permissions</SBreadcrumbItem>
      </SBreadcrumbs>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
      <SText type="supporting" color="secondary">With onClick handler (no href)</SText>
      <SBreadcrumbs label="Breadcrumb with click handlers">
        <SBreadcrumbItem :actionable="true" @activate="() =&gt; {}">Dashboard</SBreadcrumbItem>
        <SBreadcrumbItem :actionable="true" @activate="() =&gt; {}">Projects</SBreadcrumbItem>
        <SBreadcrumbItem :current="true">Project Alpha</SBreadcrumbItem>
      </SBreadcrumbs>
    </SStack>
  </SStack>
</template>
