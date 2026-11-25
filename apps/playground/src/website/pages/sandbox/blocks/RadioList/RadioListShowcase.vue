<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {RadioList, RadioListItem} from '@syntrofic/core';
import {ref} from 'vue';

const value = ref('');
</script>

<template>
  <RadioList
    label="Notification preference"
    v-model:value="value">
    <RadioListItem label="Email" value="email" />
    <RadioListItem label="SMS" value="sms" />
    <RadioListItem label="Push notification" value="push" />
  </RadioList>
</template>
