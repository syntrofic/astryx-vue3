<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {use3D} from './ThreeDContext';
import type {ThreeDGridProps} from './ThreeDGrid.types';

const props = withDefaults(defineProps<ThreeDGridProps>(), {divisions: 5});
const context = use3D();

const lines = computed(() => {
  const {project} = context;
  const {divisions} = props;
  const result: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    depth: number;
  }[] = [];
  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions;
    // X-parallel lines (along z)
    const a = project(t, 0, 0);
    const b = project(t, 0, 1);
    result.push({
      x1: a.px,
      y1: a.py,
      x2: b.px,
      y2: b.py,
      depth: (a.depth + b.depth) / 2,
    });
    // Z-parallel lines (along x)
    const c = project(0, 0, t);
    const d = project(1, 0, t);
    result.push({
      x1: c.px,
      y1: c.py,
      x2: d.px,
      y2: d.py,
      depth: (c.depth + d.depth) / 2,
    });
  }
  return result.sort((a, b) => a.depth - b.depth);
});
</script>

<template>
  <g>
    <line v-for="(line, index) in lines" :key="index" :x1="line.x1" :x2="line.x2" :y1="line.y1" :y2="line.y2" stroke="var(--color-border)" stroke-opacity="0.3" stroke-width="1" />
  </g>
</template>
