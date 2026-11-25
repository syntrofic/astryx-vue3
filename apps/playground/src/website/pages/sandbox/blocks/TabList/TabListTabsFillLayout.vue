<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Tab, TabList} from '@syntrofic/core';

const value = ref('home');
</script>

<template>
  <div style="width: 500px; max-width: 100%">
    <TabList v-model:value="value" layout="fill" has-divider>
      <Tab value="home" label="Home" />
      <Tab value="projects" label="Projects" />
      <Tab value="settings" label="Settings" />
    </TabList>
  </div>
</template>
