<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, useId} from 'vue';
import type {SankeyLinkProps} from './Sankey.types';
import {useSankey} from './SankeyContext';
import {oklch} from './oklch';

const props = withDefaults(defineProps<SankeyLinkProps>(), {color: 'gradient', opacity: 0.7, tension: 0.5});
const chart = useSankey();
const prefix = 'astryx-sankey-grad-' + useId();

const stops = computed(() => {
  const bias = props.color === 'gradient' ? 0.5 : typeof props.color === 'object' ? props.color?.gradient : null;
  return bias == null ? null : [Math.max(0, bias - 0.15) * 100 + '%', Math.min(1, bias + 0.15) * 100 + '%'] as const;
});
const ribbons = computed(() => chart.links.map((link, index) => {
  const sourceX = link.source.x + link.source.width;
  const targetX = link.target.x;
  const {sourceY, targetY, height} = link;
  const offset = (targetX - sourceX) * props.tension;
  const id = prefix + '-' + index;
  const d = [
    `M${sourceX},${sourceY}`,
    `C${sourceX + offset},${sourceY} ${targetX - offset},${targetY} ${targetX},${targetY}`,
    `L${targetX},${targetY + height}`,
    `C${targetX - offset},${targetY + height} ${sourceX + offset},${sourceY + height} ${sourceX},${sourceY + height}`,
    'Z',
  ].join(' ');
  const source = oklch(link.source.color, props.opacity);
  const target = oklch(link.target.color, props.opacity);
  const flat = !stops.value && props.color !== 'source' && props.color !== 'target';
  const fill = stops.value ? `url(#${id})` : props.color === 'source' ? source : props.color === 'target' ? target : String(props.color);
  return {
    id, sourceX, targetX, d, fill, pathOpacity: flat ? props.opacity : undefined, source, target,
    sourceMid: oklch(link.source.color, props.opacity * 0.9), targetMid: oklch(link.target.color, props.opacity * 0.9),
  };
}));
</script>

<template>
  <g>
    <defs v-if="stops">
      <linearGradient v-for="ribbon in ribbons" :id="ribbon.id" :key="ribbon.id"
        :x1="ribbon.sourceX" :x2="ribbon.targetX" y1="0" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" :stop-color="ribbon.source" />
        <stop :offset="stops[0]" :stop-color="ribbon.sourceMid" />
        <stop :offset="stops[1]" :stop-color="ribbon.targetMid" />
        <stop offset="100%" :stop-color="ribbon.target" />
      </linearGradient>
    </defs>
    <path v-for="ribbon in ribbons" :key="ribbon.id" :d="ribbon.d" :fill="ribbon.fill" :opacity="ribbon.pathOpacity" />
  </g>
</template>
