<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Tab, TabList, TabMenu} from '@syntrofic/core';

const value = ref('home');
</script>

<template>
  <TabList v-model:value="value">
    <Tab value="home" label="Home" />
    <Tab value="projects" label="Projects" />
    <TabMenu
      label="More"
      :options="[
        {value: 'analytics', label: 'Analytics'},
        {value: 'reports', label: 'Reports'},
        {value: 'billing', label: 'Billing'},
      ]"
    />
  </TabList>
</template>
