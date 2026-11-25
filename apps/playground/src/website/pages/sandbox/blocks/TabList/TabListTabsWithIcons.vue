<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import HomeIcon from './TabBlockHomeIcon.vue';
import CogIcon from './TabBlockCogIcon.vue';
import {Tab, TabList} from '@syntrofic/core';

const value = ref('home');
</script>

<template>
  <TabList v-model:value="value">
    <Tab value="home" label="Home"><template #icon><HomeIcon /></template></Tab>
    <Tab value="settings" label="Settings"><template #icon><CogIcon /></template></Tab>
  </TabList>
</template>
