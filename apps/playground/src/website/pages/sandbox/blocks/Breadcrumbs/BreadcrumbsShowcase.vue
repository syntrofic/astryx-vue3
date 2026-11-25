<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {BreadcrumbItem, Breadcrumbs} from '@syntrofic/core';
</script>

<template>
  <Breadcrumbs>
    <BreadcrumbItem href="/">Home</BreadcrumbItem>
    <BreadcrumbItem href="/projects">Projects</BreadcrumbItem>
    <BreadcrumbItem is-current>My Project</BreadcrumbItem>
  </Breadcrumbs>
</template>
