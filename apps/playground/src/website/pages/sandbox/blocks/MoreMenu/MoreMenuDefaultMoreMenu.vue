<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {MoreMenu, type DropdownMenuOption} from '@syntrofic/core';

const items: DropdownMenuOption[] = [
  {label: 'Edit', onClick: () => {}},
  {label: 'Duplicate', onClick: () => {}},
  {label: 'Delete', onClick: () => {}},
];
</script>

<template>
  <MoreMenu :items="items" />
</template>
