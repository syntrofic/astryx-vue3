<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, HStack, VStack, TextInput} from '@syntrofic/core';
import DrawerBlockPanel from './DrawerBlockPanel.vue';

const open = ref(false);
const name = ref('web-prod-04');
const owner = ref('Platform team');
</script>

<template>
  <Button label="Edit host" @click="open = true" />
  <DrawerBlockPanel v-model="open" label="Edit host" purpose="form">
    <VStack :gap="4">
      <TextInput v-model:value="name" label="Name" />
      <TextInput v-model:value="owner" label="Owner" />
    </VStack>
    <template #footer>
      <HStack h-align="end" :gap="2">
        <Button label="Cancel" variant="secondary" @click="open = false" />
        <Button label="Save" variant="primary" @click="open = false" />
      </HStack>
    </template>
  </DrawerBlockPanel>
</template>
