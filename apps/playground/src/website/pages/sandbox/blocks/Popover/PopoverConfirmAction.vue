<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, HStack, Heading, Popover, Text, VStack} from '@syntrofic/core';

const open = ref(false);
</script>

<template>
  <Popover :is-open="open" @open-change="open = $event" placement="below" label="Confirm deletion" :width="300">
    <Button label="Delete project" variant="destructive" />
    <template #content>
      <VStack :gap="3">
        <Heading :level="4">Delete project?</Heading>
        <Text type="body">This will permanently delete the project and all its data. This action cannot be undone.</Text>
        <HStack :gap="2" h-align="end">
          <Button label="Delete" variant="destructive" @click="open = false" />
          <Button label="Cancel" variant="ghost" @click="open = false" />
        </HStack>
      </VStack>
    </template>
  </Popover>
</template>
