<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {use3D} from './ThreeDContext';
import type {ThreeDAxisProps} from './ThreeDAxis.types';

withDefaults(defineProps<ThreeDAxisProps>(), {labels: true});
const context = use3D();
const origin = computed(() => context.project(0, 0, 0));
const axes = computed(() => [
  {key: context.xKey, domain: context.xDomain, end: context.project(1, 0, 0)},
  {key: context.yKey, domain: context.yDomain, end: context.project(0, 1, 0)},
  {key: context.zKey, domain: context.zDomain, end: context.project(0, 0, 1)},
]);
</script>

<template>
  <g>
    <line v-for="(axis, index) in axes" :key="index" :x1="origin.px" :y1="origin.py"
      :x2="axis.end.px" :y2="axis.end.py" stroke="var(--color-border-emphasized)" stroke-width="1.5" />
    <template v-if="labels">
      <text v-for="(axis, index) in axes" :key="index" :x="axis.end.px + 8" :y="axis.end.py"
        fill="var(--color-text-secondary)" font-size="11" dominant-baseline="central">{{ axis.key }} [{{ axis.domain[0] }}-{{ axis.domain[1] }}]</text>
    </template>
  </g>
</template>
