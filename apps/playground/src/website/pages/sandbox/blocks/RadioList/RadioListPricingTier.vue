<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {RadioList, RadioListItem, Text} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('');
</script>

<template>
  <RadioList label="Plan" v-model:value="value">
    <RadioListItem
      label="Free"
      value="free">
      <template #end-content><Text type="body" color="secondary">$0/mo</Text></template>
    </RadioListItem>
    <RadioListItem
      label="Pro"
      value="pro">
      <template #end-content><Text type="body" color="secondary">$9/mo</Text></template>
    </RadioListItem>
    <RadioListItem
      label="Enterprise"
      value="enterprise">
      <template #end-content><Text type="body" color="secondary">Custom</Text></template>
    </RadioListItem>
  </RadioList>
</template>
