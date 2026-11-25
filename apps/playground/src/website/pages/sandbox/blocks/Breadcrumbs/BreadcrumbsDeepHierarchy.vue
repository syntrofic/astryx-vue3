<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import HomeIcon from './BreadcrumbBlockHomeIcon.vue';
import {BreadcrumbItem, Breadcrumbs, Icon} from '@syntrofic/core';
</script>

<template>
  <Breadcrumbs>
    <BreadcrumbItem href="/"><template #start-icon><Icon :icon="HomeIcon" size="sm" /></template>
      Home
    </BreadcrumbItem>
    <BreadcrumbItem href="/products">Products</BreadcrumbItem>
    <BreadcrumbItem href="/products/electronics">Electronics</BreadcrumbItem>
    <BreadcrumbItem href="/products/electronics/phones">
      Phones
    </BreadcrumbItem>
    <BreadcrumbItem is-current>iPhone 15 Pro</BreadcrumbItem>
  </Breadcrumbs>
</template>
