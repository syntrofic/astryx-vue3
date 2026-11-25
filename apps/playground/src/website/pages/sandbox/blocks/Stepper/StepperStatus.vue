<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Step, Stepper} from '@syntrofic/core';

const active = ref(3);
</script>

<template>
  <div style="width: 100%; max-width: 400px">
    <Stepper
      :active-step="active"
      orientation="vertical"
      @step-click="active = $event">
      <Step
        :step="0"
        label="Email verified"
        description="you@example.com"
        status="success"
      />
      <Step
        :step="1"
        label="Phone verified"
        description="+1 (555) 012-3456"
        status="success"
      />
      <Step
        :step="2"
        label="Identity document"
        description="Passport upload failed"
        status="error"
      />
      <Step
        :step="3"
        label="Address verification"
        description="Pending review"
        status="accent"
      />
      <Step
        :step="4"
        label="Background check"
        is-optional
        description="Skipped"
      />
      <Step :step="5" label="Account activated" />
    </Stepper>
  </div>
</template>
