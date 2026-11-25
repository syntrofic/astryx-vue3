<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Kbd} from '@syntrofic/core/Kbd';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const modifiers = ['mod+k', 'shift+enter', 'ctrl+c', 'alt+tab'];
const combined = ['mod+shift+z', 'ctrl+alt+delete', 'mod+shift+p'];
const special = ['escape', 'esc', 'enter', 'return', 'backspace', 'tab', 'space'];
</script>

<template>
  <VStack :gap="3">
    <HStack :gap="4"><Kbd v-for="key in modifiers" :key="key" :keys="key" /></HStack>
    <HStack :gap="4"><Kbd v-for="key in combined" :key="key" :keys="key" /></HStack>
    <HStack :gap="4">
      <Text type="body">Special keys and aliases:</Text>
      <Kbd v-for="key in special" :key="key" :keys="key" />
    </HStack>
  </VStack>
</template>
