<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Switch} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref(false);
</script>

<template>
  <Switch
    label="Dark mode"
    description="Switch to a darker color scheme."
    v-model:value="value"
  />
</template>
