<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Switch} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref(false);
</script>

<template>
  <Switch
    label="Premium feature"
    description="Upgrade to enable this option"
    v-model:value="value"
    is-disabled
  />
</template>
