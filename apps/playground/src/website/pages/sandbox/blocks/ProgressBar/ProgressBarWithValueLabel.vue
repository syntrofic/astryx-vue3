<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ProgressBar} from '@syntrofic/core/ProgressBar';
</script>

<template>
  <ProgressBar :value="75" label="Storage used" has-value-label style="width: 300px" />
</template>
