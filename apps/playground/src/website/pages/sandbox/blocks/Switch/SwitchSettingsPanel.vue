<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Card, Switch, VStack} from '@syntrofic/core';
import {ref} from 'vue';

const notifications = ref(false);
const darkMode = ref(true);
const autoSave = ref(false);
</script>

<template>
  <Card width="100%" style="max-width: 300px">
    <VStack :gap="4">
      <Switch
        label="Enable notifications"
        v-model:value="notifications"
        label-position="start"
        label-spacing="spread"
      />
      <Switch
        label="Dark mode"
        v-model:value="darkMode"
        label-position="start"
        label-spacing="spread"
      />
      <Switch
        label="Auto-save"
        v-model:value="autoSave"
        label-position="start"
        label-spacing="spread"
      />
    </VStack>
  </Card>
</template>
