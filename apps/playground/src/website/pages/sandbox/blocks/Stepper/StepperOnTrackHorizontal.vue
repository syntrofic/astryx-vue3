<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Step, Stepper} from '@syntrofic/core';

const active = ref(2);
</script>

<template>
  <div style="width: 560px; max-width: 100%">
    <Stepper
      :active-step="active"
      orientation="horizontal"
      indicatorPosition="on-track"
      @step-click="active = $event">
      <Step :step="0" label="Workspace" indicator="number" />
      <Step :step="1" label="Team" indicator="number" />
      <Step :step="2" label="Integrations" indicator="number" />
      <Step :step="3" label="Import" indicator="number" />
      <Step :step="4" label="Launch" indicator="number" />
    </Stepper>
  </div>
</template>
