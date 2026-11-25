<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {h, ref} from 'vue';
import {Button, Tab, TabList, useToast} from '@syntrofic/core';
import FilterIcon from './TabBlockFilterIcon.vue';
import PlusIcon from './TabBlockPlusIcon.vue';

const value = ref('all');
const showToast = useToast();
</script>

<template>
  <TabList v-model:value="value" size="lg" has-divider>
    <Tab value="all" label="All items" />
    <Tab value="active" label="Active" />
    <Tab value="archived" label="Archived" />
    <div style="margin-inline-start: auto; display: flex; align-items: center; gap: 4px">
      <Button label="Filter" variant="ghost" size="lg" :icon="h(FilterIcon)" is-icon-only
        @click="showToast({body: 'Demo: filters would open here'})" />
      <Button label="New item" variant="primary" size="lg" :icon="h(PlusIcon)"
        @click="showToast({body: 'Demo: a new item form would open here'})" />
    </div>
  </TabList>
</template>
