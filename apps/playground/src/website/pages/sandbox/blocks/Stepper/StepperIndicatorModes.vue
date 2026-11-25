<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Icon, Step, Stepper, Text} from '@syntrofic/core';

const active = ref(2);
</script>

<template>
  <div style="display: flex; gap: 48px; flex-wrap: wrap">
    <div style="max-width: 220px">
      <Text type="label">None</Text>
      <Stepper
        :active-step="active"
        orientation="vertical"
        @step-click="active = $event">
        <Step :step="0" label="Account" indicator="none" />
        <Step :step="1" label="Profile" indicator="none" />
        <Step :step="2" label="Settings" indicator="none" />
        <Step :step="3" label="Review" indicator="none" />
      </Stepper>
    </div>
    <div style="max-width: 220px">
      <Text type="label">Auto</Text>
      <Stepper
        :active-step="active"
        orientation="vertical"
        @step-click="active = $event">
        <Step :step="0" label="Account" />
        <Step :step="1" label="Profile" />
        <Step :step="2" label="Settings" />
        <Step :step="3" label="Review" />
      </Stepper>
    </div>
    <div style="max-width: 220px">
      <Text type="label">Number</Text>
      <Stepper
        :active-step="active"
        orientation="vertical"
        @step-click="active = $event">
        <Step :step="0" label="Account" indicator="number" />
        <Step :step="1" label="Profile" indicator="number" />
        <Step :step="2" label="Settings" indicator="number" />
        <Step :step="3" label="Review" indicator="number" />
      </Stepper>
    </div>
    <div style="max-width: 220px">
      <Text type="label">Custom icon</Text>
      <Stepper
        :active-step="active"
        orientation="vertical"
        @step-click="active = $event">
        <Step :step="0" label="Account">
          <template #indicator><Icon icon="info" size="sm" /></template>
        </Step>
        <Step :step="1" label="Profile">
          <template #indicator><Icon icon="search" size="sm" /></template>
        </Step>
        <Step :step="2" label="Settings">
          <template #indicator><Icon icon="wrench" size="sm" /></template>
        </Step>
        <Step :step="3" label="Review">
          <template #indicator><Icon icon="check" size="sm" /></template>
        </Step>
      </Stepper>
    </div>
  </div>
</template>
