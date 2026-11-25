<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Switch} from '@syntrofic/core';
import {ref} from 'vue';

const enabled = ref(true);
</script>

<template>
  <Switch
    label="Enable notifications"
    v-model:value="enabled"
  />
</template>
