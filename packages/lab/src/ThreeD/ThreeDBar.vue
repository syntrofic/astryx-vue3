<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {use3D} from './ThreeDContext';
import type {ThreeDBarProps} from './ThreeDBar.types';

const props = withDefaults(defineProps<ThreeDBarProps>(), {barWidth: 0.06, barDepth: 0.06});
const context = use3D();

function face(points: {px: number; py: number}[]) {
  return points.map(point => `${point.px},${point.py}`).join(' ');
}
const bars = computed(() => {
  const {data, xKey, yKey, zKey, project, xDomain, yDomain, zDomain, normalize} = context;
  const {barWidth, barDepth} = props;
  return data
    .map((d, i) => {
      const nx = normalize(d[xKey] as number, xDomain);
      const ny = normalize(d[yKey] as number, yDomain);
      const nz = normalize(d[zKey] as number, zDomain);
      const hw = barWidth / 2;
      const hd = barDepth / 2;

      // Bar goes from y=0 to y=ny
      // Four top corners of the bar
      const topFL = project(nx - hw, ny, nz - hd); // front-left
      const topFR = project(nx + hw, ny, nz - hd); // front-right
      const topBL = project(nx - hw, ny, nz + hd); // back-left
      const topBR = project(nx + hw, ny, nz + hd); // back-right

      // Four bottom corners (y=0)
      const botFL = project(nx - hw, 0, nz - hd);
      const botFR = project(nx + hw, 0, nz - hd);
      const botBL = project(nx - hw, 0, nz + hd);
      const botBR = project(nx + hw, 0, nz + hd);

      // Average depth for sorting
      const avgDepth =
        (topFL.depth + topBR.depth + botFL.depth + botBR.depth) / 4;

      return {
        topFL,
        topFR,
        topBL,
        topBR,
        botFL,
        botFR,
        botBL,
        botBR,
        avgDepth,
        index: i,
        ny,
      };
    })
    .sort((a, b) => a.avgDepth - b.avgDepth);
});
</script>

<template>
  <g>
    <g v-for="bar in bars" :key="bar.index">
      <polygon :points="face([bar.botFL, bar.botFR, bar.topFR, bar.topFL])" :fill="color" fill-opacity="0.9" :stroke="color" stroke-width="0.5" />
      <polygon :points="face([bar.botFR, bar.botBR, bar.topBR, bar.topFR])" :fill="color" fill-opacity="0.7" :stroke="color" stroke-width="0.5" />
      <polygon :points="face([bar.topFL, bar.topFR, bar.topBR, bar.topBL])" :fill="color" fill-opacity="1" :stroke="color" stroke-width="0.5" />
    </g>
  </g>
</template>
