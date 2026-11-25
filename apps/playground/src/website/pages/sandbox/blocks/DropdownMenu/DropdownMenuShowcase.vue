<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core';

const items: DropdownMenuOption[] = [
  {label: 'Edit', onClick: () => {}},
  {label: 'Duplicate', onClick: () => {}},
  {label: 'Delete', onClick: () => {}},
];
</script>

<template>
  <DropdownMenu :button="{label: 'Actions'}" :items="items" />
</template>
