<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Step, Stepper} from '@syntrofic/core';

const active = ref(1);
</script>

<template>
  <div style="width: 320px">
    <Stepper
      :active-step="active"
      orientation="horizontal"
      @step-click="active = $event"
      :horizontal-options="{minimumStepWidth: 112, collapsedVariant: 'withLabelAndControls'}">
      <Step :step="0" label="Cart" />
      <Step :step="1" label="Shipping" description="Where it goes" />
      <Step :step="2" label="Delivery" />
      <Step :step="3" label="Payment" />
    </Stepper>
  </div>
</template>
