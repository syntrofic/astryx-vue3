<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {InputGroup, InputGroupText, Stack, TextInput} from '@syntrofic/core';

const price = ref('');
const url = ref('');
</script>

<template>
  <Stack direction="vertical" :gap="4" width="100%" style="max-width: 400px">
    <InputGroup label="Price">
      <InputGroupText>$</InputGroupText>
      <TextInput
        label="Amount"
        is-label-hidden
        v-model:value="price"
        placeholder="0.00"
      />
    </InputGroup>
    <InputGroup label="Website">
      <InputGroupText>https://</InputGroupText>
      <TextInput
        label="URL"
        is-label-hidden
        v-model:value="url"
        placeholder="example"
      />
      <InputGroupText>.com</InputGroupText>
    </InputGroup>
  </Stack>
</template>
