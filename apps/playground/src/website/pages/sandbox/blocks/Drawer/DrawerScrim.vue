<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, HStack, Text} from '@syntrofic/core';
import DrawerBlockPanel from './DrawerBlockPanel.vue';

const openModal = ref(false);
const openPanel = ref(false);
</script>

<template>
  <HStack :gap="2">
    <Button label="Open modal drawer" @click="openModal = true" />
    <Button label="Open non-modal drawer" @click="openPanel = true" />
  </HStack>
  <DrawerBlockPanel v-model="openModal" label="Edit details">
    <Text type="body">The scrim blocks the page behind this modal drawer.</Text>
  </DrawerBlockPanel>
  <DrawerBlockPanel v-model="openPanel" label="Inspector" :has-scrim="false">
    <Text type="body">The page behind this non-modal drawer stays interactive.</Text>
  </DrawerBlockPanel>
</template>
