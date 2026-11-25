<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Button, Divider, HStack, Heading, Popover, Text, VStack} from '@syntrofic/core';

const shortcuts = [
  {key: '⌘K', action: 'Command palette'},
  {key: '⌘/', action: 'Toggle sidebar'},
  {key: '⌘.', action: 'Quick actions'},
];
</script>

<template>
  <Popover placement="below" label="Keyboard shortcuts" :width="260">
    <Button label="Shortcuts" />
    <template #content>
      <VStack :gap="2">
        <Heading :level="4">Keyboard shortcuts</Heading>
        <Divider />
        <HStack v-for="shortcut in shortcuts" :key="shortcut.key" :gap="3">
          <Text type="body" weight="bold">{{ shortcut.key }}</Text>
          <Text type="body">{{ shortcut.action }}</Text>
        </HStack>
      </VStack>
    </template>
  </Popover>
</template>
