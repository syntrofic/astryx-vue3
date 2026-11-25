<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {BreadcrumbItem, Breadcrumbs, Stack, Text} from '@syntrofic/core';
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Default
      </Text>
      <Breadcrumbs label="Default breadcrumb">
        <BreadcrumbItem href="/">Home</BreadcrumbItem>
        <BreadcrumbItem href="/projects">Projects</BreadcrumbItem>
        <BreadcrumbItem is-current>My Project</BreadcrumbItem>
      </Breadcrumbs>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Supporting
      </Text>
      <Breadcrumbs label="Supporting breadcrumb" variant="supporting">
        <BreadcrumbItem href="/">Home</BreadcrumbItem>
        <BreadcrumbItem href="/projects">Projects</BreadcrumbItem>
        <BreadcrumbItem is-current>My Project</BreadcrumbItem>
      </Breadcrumbs>
    </Stack>
  </Stack>
</template>
