<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {RadioList, RadioListItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('');
</script>

<template>
  <RadioList
    label="Notification preference"
    description="Choose how you would like to be notified"
    v-model:value="value">
    <RadioListItem
      label="Email"
      value="email"
      description="Receive notifications via email"
    />
    <RadioListItem
      label="SMS"
      value="sms"
      description="Standard messaging rates apply"
    />
    <RadioListItem
      label="Push notification"
      value="push"
      description="Instant alerts on your device"
    />
  </RadioList>
</template>
