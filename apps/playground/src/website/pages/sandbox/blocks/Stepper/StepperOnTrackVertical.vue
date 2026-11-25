<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Step, Stepper} from '@syntrofic/core';

const active = ref(2);
</script>

<template>
  <div style="width: 100%; max-width: 400px">
    <Stepper
      :active-step="active"
      orientation="vertical"
      indicatorPosition="on-track"
      @step-click="active = $event">
      <Step
        :step="0"
        label="Create workspace"
        description="Name and configure your workspace"
      />
      <Step
        :step="1"
        label="Invite team members"
        description="Add collaborators by email"
      />
      <Step
        :step="2"
        label="Set up integrations"
        description="Connect Slack, GitHub, Jira"
      />
      <Step
        :step="3"
        label="Import data"
        description="Bring in existing projects"
      />
      <Step :step="4" label="Launch" description="Go live with your team" />
    </Stepper>
  </div>
</template>
