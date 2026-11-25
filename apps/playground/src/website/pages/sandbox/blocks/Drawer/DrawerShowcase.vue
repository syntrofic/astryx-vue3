<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, Text} from '@syntrofic/core';
import DrawerBlockPanel from './DrawerBlockPanel.vue';

const open = ref(false);
</script>

<template>
  <Button label="Open drawer" @click="open = true" />
  <DrawerBlockPanel v-model="open" label="Details" :width="360">
    <Text type="body">Close with Escape, the scrim, or the close button.</Text>
  </DrawerBlockPanel>
</template>
