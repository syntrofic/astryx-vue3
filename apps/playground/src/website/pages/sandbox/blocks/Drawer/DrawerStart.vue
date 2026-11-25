<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, Text} from '@syntrofic/core';
import DrawerBlockPanel from './DrawerBlockPanel.vue';

const open = ref(false);
</script>

<template>
  <Button label="Open start drawer" @click="open = true" />
  <DrawerBlockPanel v-model="open" label="Navigation" side="start">
    <Text type="body">The start edge follows the page's writing direction.</Text>
  </DrawerBlockPanel>
</template>
