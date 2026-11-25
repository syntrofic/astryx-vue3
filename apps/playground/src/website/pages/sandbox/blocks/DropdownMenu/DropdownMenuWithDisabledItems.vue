<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {DropdownMenu, type DropdownMenuOption, Text, VStack} from '@syntrofic/core';

const lastAction = ref<string | null>(null);

const items: DropdownMenuOption[] = [
  {label: 'Invite member', onClick: () => { lastAction.value = 'Invite'; }},
  {label: 'Edit roles', onClick: () => { lastAction.value = 'Edit roles'; }},
  {type: 'divider'},
  {label: 'Transfer ownership', isDisabled: true},
  {label: 'Delete team', isDisabled: true},
];
</script>

<template>
  <VStack :gap="3">
    <DropdownMenu :button="{label: 'Manage team'}" :items="items" />
    <Text v-if="lastAction" type="supporting" color="secondary">Last action: {{ lastAction }}</Text>
    <Text type="supporting" color="secondary">Destructive actions are disabled for non-admin users</Text>
  </VStack>
</template>
