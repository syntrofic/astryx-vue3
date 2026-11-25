<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {CheckboxList, CheckboxListItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref<string[]>(['email']);
</script>

<template>
  <CheckboxList
    label="Notification preferences"
    description="Choose how you would like to be notified"
    v-model:value="value"
    has-dividers>
    <CheckboxListItem
      label="Email"
      value="email"
      description="Weekly digest every Monday"
    />
    <CheckboxListItem
      label="Push notification"
      value="push"
      description="Instant alerts on your device"
    />
    <CheckboxListItem
      label="SMS"
      value="sms"
      description="Standard messaging rates apply"
    />
  </CheckboxList>
</template>
