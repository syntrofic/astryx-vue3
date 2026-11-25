<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {h, ref} from 'vue';
import {DropdownMenu, type DropdownMenuOption, Text, VStack, Icon, type DropdownMenuButtonProps} from '@syntrofic/core';
import {MenuMoreHorizontalIcon} from './menuBlockIcons';

const lastAction = ref<string | null>(null);
const button: DropdownMenuButtonProps = {label: 'More actions', icon: h(Icon, {icon: MenuMoreHorizontalIcon}), variant: 'ghost', isIconOnly: true};

const items: DropdownMenuOption[] = [
  {label: 'Copy link', onClick: () => { lastAction.value = 'Copy link'; }},
  {label: 'Download', onClick: () => { lastAction.value = 'Download'; }},
  {label: 'Print', onClick: () => { lastAction.value = 'Print'; }},
  {type: 'divider'},
  {label: 'Report', onClick: () => { lastAction.value = 'Report'; }},
];
</script>

<template>
  <VStack :gap="3">
    <DropdownMenu :button="button" :has-chevron="false" :items="items" />
    <Text v-if="lastAction" type="supporting" color="secondary">Last action: {{ lastAction }}</Text>
  </VStack>
</template>
