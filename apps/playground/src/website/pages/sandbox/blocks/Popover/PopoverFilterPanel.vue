<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, CheckboxInput, Divider, HStack, Heading, Popover, VStack} from '@syntrofic/core';

const open = ref(false);
const defaults = [true, false, true, false];
const filters = ref([...defaults]);
const labels = ['Active', 'Archived', 'Drafts', 'Shared with me'];
</script>

<template>
  <Popover :is-open="open" @open-change="open = $event" placement="below" label="Filter" :width="240">
    <Button label="Filter" />
    <template #content>
      <VStack :gap="3">
        <Heading :level="4">Filter by status</Heading>
        <Divider />
        <CheckboxInput v-for="(label, index) in labels" :key="label" :label="label" :value="filters[index]"
          @change="filters[index] = !filters[index]" />
        <Divider />
        <HStack :gap="2" h-align="end">
          <Button label="Apply" variant="primary" @click="open = false" />
          <Button label="Reset" variant="ghost" @click="filters = [...defaults]" />
        </HStack>
      </VStack>
    </template>
  </Popover>
</template>
