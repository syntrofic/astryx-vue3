<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {RadioList, RadioListItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('md');
</script>

<template>
  <RadioList
    label="Size"
    orientation="horizontal"
    v-model:value="value">
    <RadioListItem label="Small" value="sm" />
    <RadioListItem label="Medium" value="md" />
    <RadioListItem label="Large" value="lg" />
  </RadioList>
</template>
