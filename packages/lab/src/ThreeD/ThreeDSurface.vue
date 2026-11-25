<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {use3D} from './ThreeDContext';
import type {ThreeDSurfaceProps} from './ThreeDSurface.types';

const props = withDefaults(defineProps<ThreeDSurfaceProps>(), {opacity: 0.8, wireframe: false});
const context = use3D();

function lerpColor(colors: string[], t: number): string {
  if (colors.length === 0) return 'currentColor';
  const clamped = Math.max(0, Math.min(1, t));
  if (colors.length === 1) {
    return colors[0]!;
  }
  const scaled = clamped * (colors.length - 1);
  const lo = Math.floor(scaled);
  const hi = Math.min(lo + 1, colors.length - 1);
  // Simple: just return the nearest
  return scaled - lo < 0.5 ? colors[lo]! : colors[hi]!;
}

const faces = computed(() => {
  const {data, xKey, yKey, zKey, project, xDomain, yDomain, zDomain, normalize} = context;
  const {colorRange} = props;
  // Detect grid dimensions from unique x and z values
  const xVals = [...new Set(data.map(d => d[xKey] as number))].sort(
    (a, b) => a - b,
  );
  const zVals = [...new Set(data.map(d => d[zKey] as number))].sort(
    (a, b) => a - b,
  );
  const cols = xVals.length;
  const rows = zVals.length;

  if (cols < 2 || rows < 2) {
    return [];
  }

  // Build lookup grid
  const grid = new Map<string, Record<string, unknown>>();
  for (const d of data) {
    grid.set(`${d[xKey]},${d[zKey]}`, d);
  }

  const result: {points: string; color: string; depth: number}[] = [];

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const corners = [
        grid.get(`${xVals[c]},${zVals[r]}`),
        grid.get(`${xVals[c + 1]},${zVals[r]}`),
        grid.get(`${xVals[c + 1]},${zVals[r + 1]}`),
        grid.get(`${xVals[c]},${zVals[r + 1]}`),
      ];

      if (corners.some(c => !c)) {
        continue;
      }

      const validCorners = corners.filter(
        (c): c is Record<string, unknown> => c != null,
      );

      const projected = validCorners.map(d => {
        const nx = normalize(d[xKey] as number, xDomain);
        const ny = normalize(d[yKey] as number, yDomain);
        const nz = normalize(d[zKey] as number, zDomain);
        return {...project(nx, ny, nz), ny};
      });

      const avgY = projected.reduce((s, p) => s + p.ny, 0) / 4;
      const avgDepth = projected.reduce((s, p) => s + p.depth, 0) / 4;
      const color = lerpColor(colorRange, avgY);

      result.push({
        points: projected.map(p => `${p.px},${p.py}`).join(' '),
        color,
        depth: avgDepth,
      });
    }
  }

  return result.sort((a, b) => a.depth - b.depth);
});
</script>

<template>
  <g>
    <polygon v-for="(face, index) in faces" :key="index" :points="face.points" :fill="wireframe ? 'none' : face.color"
      :fill-opacity="opacity" :stroke="face.color" :stroke-width="wireframe ? 1 : 0.5" :stroke-opacity="wireframe ? 0.8 : 0.3" />
  </g>
</template>
