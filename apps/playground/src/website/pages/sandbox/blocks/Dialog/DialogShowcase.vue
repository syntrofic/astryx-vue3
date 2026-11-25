<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Dialog, DialogHeader, Layout, LayoutContent, Text} from '@syntrofic/core';

const keepOpen = () => {};
</script>

<template>
  <Dialog is-open is-inline :on-open-change="keepOpen">
    <Layout>
      <template #header><DialogHeader title="Modal Title" :on-open-change="keepOpen" /></template>
      <template #content><LayoutContent><Text type="body">Dialog content goes here.</Text></LayoutContent></template>
    </Layout>
  </Dialog>
</template>
