<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {CheckboxInput, Stack, type CheckboxInputValue} from '@syntrofic/core';
import {ref} from 'vue';

const checked = ref<CheckboxInputValue>(true);
const unchecked = ref<CheckboxInputValue>(false);
const disabled = ref<CheckboxInputValue>(false);
const indeterminate = ref<CheckboxInputValue>('indeterminate');
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <CheckboxInput
      label="Checked"
      description="This checkbox is currently on."
      v-model:value="checked"
    />
    <CheckboxInput
      label="Unchecked"
      description="This checkbox is currently off."
      v-model:value="unchecked"
    />
    <CheckboxInput
      label="Disabled"
      description="This checkbox cannot be changed."
      v-model:value="disabled"
      is-disabled
    />
    <CheckboxInput
      label="Indeterminate"
      description="This checkbox represents a partial selection."
      v-model:value="indeterminate"
    />
  </Stack>
</template>
