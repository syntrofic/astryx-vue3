<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Badge, CheckboxList, CheckboxListItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref<string[]>(['free']);
</script>

<template>
  <CheckboxList
    label="Add-on packages"
    v-model:value="value"
    has-dividers>
    <CheckboxListItem
      label="Free tier"
      value="free"
      description="Basic features included">
      <template #end-content><Badge variant="success" label="$0/mo" /></template>
    </CheckboxListItem>
    <CheckboxListItem
      label="Pro tier"
      value="pro"
      description="Advanced analytics and integrations">
      <template #end-content><Badge variant="info" label="$9/mo" /></template>
    </CheckboxListItem>
    <CheckboxListItem
      label="Enterprise"
      value="enterprise"
      description="Custom solutions and dedicated support">
      <template #end-content><Badge variant="purple" label="Custom" /></template>
    </CheckboxListItem>
  </CheckboxList>
</template>
