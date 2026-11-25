<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Stack, TimeInput, type ISOTimeString} from '@syntrofic/core';

const disabledVal = ref<ISOTimeString | undefined>('10:00' as ISOTimeString);
const errorVal = ref<ISOTimeString | undefined>('22:00' as ISOTimeString);
const warningVal = ref<ISOTimeString | undefined>('07:00' as ISOTimeString);
const successVal = ref<ISOTimeString | undefined>('10:00' as ISOTimeString);
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <TimeInput
      label="Disabled field"
      v-model:value="disabledVal"
      is-disabled
    />
    <TimeInput
      label="Error message"
      v-model:value="errorVal"
      :status="{type: 'error', message: 'Time must be during business hours'}"
    />
    <TimeInput
      label="Warning message"
      v-model:value="warningVal"
      :status="{type: 'warning', message: 'Early morning — are you sure?'}"
    />
    <TimeInput
      label="Success message"
      v-model:value="successVal"
      :status="{type: 'success', message: 'Time slot is available'}"
    />
  </Stack>
</template>
