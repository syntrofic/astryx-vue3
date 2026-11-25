<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {FormLayout, TextInput} from '@syntrofic/core';

const first = ref('Priya');
const last = ref('Sharma');
const email = ref('priya.sharma@example.com');
const city = ref('San Francisco');
const state = ref('CA');
const zip = ref('94105');
</script>

<template>
  <FormLayout>
    <FormLayout direction="horizontal">
      <TextInput label="First Name" v-model:value="first" />
      <TextInput label="Last Name" v-model:value="last" />
    </FormLayout>
    <TextInput label="Email" v-model:value="email" />
    <FormLayout direction="horizontal">
      <TextInput label="City" v-model:value="city" />
      <TextInput label="State" v-model:value="state" />
      <TextInput label="ZIP" v-model:value="zip" />
    </FormLayout>
  </FormLayout>
</template>
