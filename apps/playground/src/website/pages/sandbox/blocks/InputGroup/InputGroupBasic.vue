<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {InputGroup, InputGroupText, TextInput} from '@syntrofic/core';

const price = ref('');
</script>

<template>
  <div style="width: 320px">
    <InputGroup label="Price">
      <InputGroupText>$</InputGroupText>
      <TextInput
        label="Amount"
        is-label-hidden
        v-model:value="price"
        placeholder="0.00"
      />
      <InputGroupText>USD</InputGroupText>
    </InputGroup>
  </div>
</template>
