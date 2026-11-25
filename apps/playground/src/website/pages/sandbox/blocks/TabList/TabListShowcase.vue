<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Tab, TabList} from '@syntrofic/core';

const value = ref('home');
</script>

<template>
  <TabList v-model:value="value">
    <Tab value="home" label="Home" />
    <Tab value="projects" label="Projects" />
    <Tab value="settings" label="Settings" />
  </TabList>
</template>
