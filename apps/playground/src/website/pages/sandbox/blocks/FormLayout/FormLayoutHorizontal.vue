<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {FormLayout, TextInput} from '@syntrofic/core';

const first = ref('Jordan');
const last = ref('Rivera');
</script>

<template>
  <FormLayout direction="horizontal" style="width: 100%; max-width: 400px">
    <TextInput label="First Name" v-model:value="first" />
    <TextInput label="Last Name" v-model:value="last" />
  </FormLayout>
</template>
