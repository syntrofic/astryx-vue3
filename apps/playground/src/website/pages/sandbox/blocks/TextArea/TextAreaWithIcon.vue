<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {TextArea} from '@syntrofic/core';
import {ComposeIcon} from '../../../../../templates/shared/templateIcons';

const value = ref('');
</script>

<template>
  <div style="width: 400px; max-width: 100%">
    <TextArea
      label="Meeting notes"
      description="Capture key decisions and action items."
      v-model:value="value"
      placeholder="What was discussed?"
      :start-icon="ComposeIcon"
    />
  </div>
</template>
