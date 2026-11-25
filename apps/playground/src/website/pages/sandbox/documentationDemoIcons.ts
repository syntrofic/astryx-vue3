// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';

function svg(children: VNode[]) {
  return h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  }, children);
}

export const externalLinkIcon = () => svg([
  h('path', {d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'}),
  h('polyline', {points: '15 3 21 3 21 9'}),
  h('line', {x1: 10, y1: 14, x2: 21, y2: 3}),
]);

export const sunIcon = () => svg([
  h('circle', {cx: 12, cy: 12, r: 4}),
  ...['M12 2v2', 'M12 20v2', 'm4.93 4.93 1.41 1.41', 'm17.66 17.66 1.41 1.41',
    'M2 12h2', 'M20 12h2', 'm6.34 17.66-1.41 1.41', 'm19.07 4.93-1.41 1.41'].map(d => h('path', {d})),
]);

export const maximizeIcon = () => svg(
  ['M8 3H5a2 2 0 0 0-2 2v3', 'M21 8V5a2 2 0 0 0-2-2h-3', 'M3 16v3a2 2 0 0 0 2 2h3',
    'M16 21h3a2 2 0 0 0 2-2v-3'].map(d => h('path', {d})),
);
