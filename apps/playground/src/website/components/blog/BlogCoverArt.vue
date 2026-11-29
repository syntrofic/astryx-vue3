<script setup lang="ts">
// Adapted from Astryx BlogCoverArt.tsx, © Meta Platforms, Inc. and affiliates (MIT).
import {computed, useId} from 'vue';
import {BRAND_MARK} from '../../site/brandMarks';
const props = defineProps<{seed: string; feature?: boolean}>();
const VB_W = 160;
const VB_H = 90;
const markPath = /<path d="([^"]+)"/.exec(BRAND_MARK)?.[1];
const id = useId();
const markId = `blog-cover-mark-${id}`;
const yellowId = `blog-cover-yellow-${id}`;
const pinkId = `blog-cover-pink-${id}`;

// FNV-1a: small, stable string -> uint32 hash (matches no library; inline so
// the seed->art mapping is self-contained and deterministic across renders).
function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// mulberry32: seeded PRNG so all randomized choices (layout, gradient position,
// accent marks) are a pure function of the seed.
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Cell {
  x: number;
  y: number;
  size: number;
}

// Even grid with a small gap. Denser for the larger feature card so the mark
// pixel size stays similar across card sizes.
function gridCells(feature: boolean): Cell[] {
  const cols = feature ? 13 : 11;
  const gap = 2;
  const margin = 1;
  const cell = (VB_W - margin * 2) / cols;
  const rows = Math.round((VB_H - margin * 2) / cell);
  const size = cell - gap;
  const cells: Cell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        x: margin + c * cell + gap / 2,
        y: margin + r * cell + gap / 2,
        size,
      });
    }
  }
  return cells;
}

// Phyllotaxis (sunflower) spiral: even, non-overlapping distribution that fades
// out toward the corners. x is stretched to fill the 16:9 field.
function spiralCells(feature: boolean): Cell[] {
  const count = feature ? 130 : 90;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const cx = VB_W / 2;
  const cy = VB_H / 2;
  const radial = feature ? 5.2 : 6;
  const size = feature ? 7.2 : 8.2;
  const cells: Cell[] = [];
  for (let n = 1; n <= count; n++) {
    const radius = radial * Math.sqrt(n);
    const theta = n * golden;
    const x = cx + radius * Math.cos(theta) * 1.55;
    const y = cy + radius * Math.sin(theta);
    if (x < -size || x > VB_W + size || y < -size || y > VB_H + size) {
      continue;
    }
    cells.push({x: x - size / 2, y: y - size / 2, size});
  }
  return cells;
}

const art = computed(() => {
  const rng = makeRng(hashString(props.seed));
  const feature = props.feature === true;
  const cells = rng() < 0.5 ? spiralCells(feature) : gridCells(feature);
  const yellowX = 6 + rng() * 22;
  const yellowY = 68 + rng() * 24;
  const pinkX = 72 + rng() * 22;
  const pinkY = 8 + rng() * 22;
  const accentCount = 3 + Math.floor(rng() * 3) + (feature ? 1 : 0);
  const accents = new Set<number>();
  while (accents.size < accentCount && accents.size < cells.length) {
    accents.add(Math.floor(rng() * cells.length));
  }
  return {cells, yellowX, yellowY, pinkX, pinkY, accents};
});
</script>

<template>
  <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <path :id="markId" :d="markPath" />
      <radialGradient :id="yellowId" :cx="`${art.yellowX}%`" :cy="`${art.yellowY}%`" r="75%">
        <stop offset="0%" stop-color="var(--color-background-yellow)" />
        <stop offset="100%" stop-color="var(--color-background-yellow)" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="pinkId" :cx="`${art.pinkX}%`" :cy="`${art.pinkY}%`" r="70%">
        <stop offset="0%" stop-color="var(--color-background-pink)" />
        <stop offset="100%" stop-color="var(--color-background-pink)" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="160" height="90" fill="var(--color-background-body)" />
    <rect width="160" height="90" :fill="`url(#${yellowId})`" />
    <rect width="160" height="90" :fill="`url(#${pinkId})`" />
    <use v-for="(cell, index) in art.cells" :key="index" :href="`#${markId}`"
      :transform="`translate(${cell.x} ${cell.y}) scale(${cell.size / 40})`"
      :fill="art.accents.has(index) ? 'var(--color-brand)' : 'var(--color-text-primary)'"
      :opacity="art.accents.has(index) ? 1 : 0.06" />
  </svg>
</template>

<style scoped>
svg { display: block; width: 100%; height: 100%; }
</style>
