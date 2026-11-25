<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {NumberInput, VStack} from '@syntrofic/core';

const error = ref<number | null>(-5);
const warning = ref<number | null>(150);
const success = ref<number | null>(25);
</script>

<template>
  <div style="width: 300px">
    <VStack :gap="4">
      <NumberInput
        label="Budget"
        v-model:value="error"
        :status="{type: 'error', message: 'Must be a positive amount'}"
      />
      <NumberInput
        label="Headcount"
        v-model:value="warning"
        :status="{type: 'warning', message: 'Exceeds typical team size'}"
      />
      <NumberInput
        label="Completion"
        units="%"
        v-model:value="success"
        :status="{type: 'success', message: 'On track'}"
      />
    </VStack>
  </div>
</template>
