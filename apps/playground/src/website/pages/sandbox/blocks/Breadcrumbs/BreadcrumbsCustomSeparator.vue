<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {BreadcrumbItem, Breadcrumbs, Stack, Text} from '@syntrofic/core';

const separators = [
  {char: '›', label: 'Chevron', needsRtlMirror: false},
  {char: '→', label: 'Arrow', needsRtlMirror: true},
  {char: '·', label: 'Dot', needsRtlMirror: false},
];
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack v-for="{char, label, needsRtlMirror} in separators" :key="label" direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">{{ label }}</Text>
      <Breadcrumbs :label="`Breadcrumb, ${label} separator`" :separator="char">
        <template v-if="needsRtlMirror" #separator><span class="breadcrumb-block-arrow">{{ char }}</span></template>
        <BreadcrumbItem href="/">Home</BreadcrumbItem>
        <BreadcrumbItem href="/docs">Docs</BreadcrumbItem>
        <BreadcrumbItem is-current>API Reference</BreadcrumbItem>
      </Breadcrumbs>
    </Stack>
  </Stack>
</template>

<style scoped>
.breadcrumb-block-arrow:dir(rtl) { display: inline-block; transform: scaleX(-1); }
</style>
