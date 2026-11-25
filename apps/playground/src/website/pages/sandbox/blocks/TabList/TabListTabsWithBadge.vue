<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Badge, Tab, TabList} from '@syntrofic/core';

const value = ref('inbox');
</script>

<template>
  <TabList v-model:value="value">
    <Tab
      value="inbox"
      label="Inbox"
    ><template #end-content><Badge variant="error" label="5" /></template></Tab>
    <Tab value="sent" label="Sent" />
    <Tab
      value="drafts"
      label="Drafts"
    ><template #end-content><Badge variant="neutral" label="2" /></template></Tab>
  </TabList>
</template>
