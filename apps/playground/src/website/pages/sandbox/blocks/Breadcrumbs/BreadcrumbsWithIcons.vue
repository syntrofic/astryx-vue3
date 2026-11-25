<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import HomeIcon from './BreadcrumbBlockHomeIcon.vue';
import {SettingsIcon} from '../../../../../templates/shared/templateIcons';
import {BreadcrumbItem, Breadcrumbs, Icon} from '@syntrofic/core';
</script>

<template>
  <Breadcrumbs>
    <BreadcrumbItem href="/"><template #start-icon><Icon :icon="HomeIcon" size="sm" /></template>
      Home
    </BreadcrumbItem>
    <BreadcrumbItem
      href="/settings"><template #start-icon><Icon :icon="SettingsIcon" size="sm" /></template>
      Settings
    </BreadcrumbItem>
    <BreadcrumbItem is-current>Profile</BreadcrumbItem>
  </Breadcrumbs>
</template>
