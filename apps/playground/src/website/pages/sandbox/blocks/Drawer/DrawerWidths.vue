<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, HStack, Text} from '@syntrofic/core';
import DrawerBlockPanel from './DrawerBlockPanel.vue';

const open = ref(false);
const width = ref<number | string>(320);
function openAtWidth(value: number | string) {
  width.value = value;
  open.value = true;
}
</script>

<template>
  <HStack :gap="2">
    <Button label="320px" @click="openAtWidth(320)" />
    <Button label="32rem" @click="openAtWidth('32rem')" />
    <Button label="50%" @click="openAtWidth('50%')" />
  </HStack>
  <DrawerBlockPanel v-model="open" label="Width budget" :width="width">
    <Text type="body">Width: {{ typeof width === 'number' ? `${width}px` : width }}</Text>
  </DrawerBlockPanel>
</template>
