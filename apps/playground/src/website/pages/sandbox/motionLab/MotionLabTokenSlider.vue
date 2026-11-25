<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Slider} from '@syntrofic/core/Slider';
import {parseMs, useMotionLab} from './motionLabStore';

withDefaults(defineProps<{token: string; label?: string; min?: number; max?: number; step?: number}>(), {
  min: 0, max: 900, step: 5,
});
const {rawToken, setToken} = useMotionLab();
</script>

<template>
  <div style="width: 100%; max-width: 540px">
    <Slider :label="label ?? token.replace(/^--(duration|stagger)-/, '')"
      :value="parseMs(rawToken(token))" :min="min" :max="max" :step="step" value-display="text"
      :format-value="value => `${value}ms`" :on-change="value => setToken(token, `${value}ms`)" />
  </div>
</template>
