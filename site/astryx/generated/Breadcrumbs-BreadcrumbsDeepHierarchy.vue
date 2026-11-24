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
    <SBreadcrumbItem href="/products">Products</SBreadcrumbItem>
    <SBreadcrumbItem href="/products/electronics">Electronics</SBreadcrumbItem>
    <SBreadcrumbItem href="/products/electronics/phones">Phones</SBreadcrumbItem>
    <SBreadcrumbItem :current="true">iPhone 15 Pro</SBreadcrumbItem>
  </SBreadcrumbs>
</template>
