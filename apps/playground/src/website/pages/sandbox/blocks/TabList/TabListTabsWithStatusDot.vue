<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {StatusDot, Tab, TabList} from '@syntrofic/core';

const value = ref('production');
</script>

<template>
  <TabList v-model:value="value">
    <Tab
      value="production"
      label="Production"
    ><template #end-content><StatusDot variant="success" label="Healthy" /></template></Tab>
    <Tab
      value="staging"
      label="Staging"
    ><template #end-content><StatusDot variant="warning" label="Degraded" /></template></Tab>
    <Tab value="development" label="Development" />
  </TabList>
</template>
