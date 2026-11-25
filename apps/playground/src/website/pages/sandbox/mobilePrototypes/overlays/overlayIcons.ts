// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type SVGAttributes} from 'vue';

function icon(nodes: () => ReturnType<typeof h>[]) {
  return (props: SVGAttributes = {}) => h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
    strokeLinecap: 'round', strokeLinejoin: 'round', width: 18, height: 18, ...props,
  }, nodes());
}

export const ChevronRight = icon(() => [h('polyline', {points: '9 18 15 12 9 6'})]);
export const FilterIcon = icon(() => [h('polygon', {points: '22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3'})]);
export const MenuIcon = icon(() => [6, 12, 18].map(y => h('line', {x1: 3, y1: y, x2: 21, y2: y})));
export const BackIcon = icon(() => [
  h('line', {x1: 19, y1: 12, x2: 5, y2: 12}),
  h('polyline', {points: '12 19 5 12 12 5'}),
]);
