<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, Divider, Heading, Popover, Text, VStack} from '@syntrofic/core';

const open = ref(false);
</script>

<template>
  <Popover :is-open="open" @open-change="open = $event" :has-auto-focus="false" placement="below" label="Settings" :width="280">
    <Button label="Settings" />
    <template #content>
      <VStack :gap="3">
        <Heading :level="4" :tabindex="0">Settings</Heading>
        <Divider />
        <Text type="body">Notifications, dark mode, and sound preferences.</Text>
      </VStack>
    </template>
  </Popover>
</template>
