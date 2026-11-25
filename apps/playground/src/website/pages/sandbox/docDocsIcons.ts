// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';

const paths = {
  hamburger: [
    ['line', {x1: "3", y1: "6", x2: "21", y2: "6"}],
    ['line', {x1: "3", y1: "12", x2: "21", y2: "12"}],
    ['line', {x1: "3", y1: "18", x2: "21", y2: "18"}],
  ],
  sidebarCollapse: [
    ['rect', {x: "3", y: "3", width: "18", height: "18", rx: "2"}],
    ['line', {x1: "9", y1: "3", x2: "9", y2: "21"}],
    ['polyline', {points: "14 9 11 12 14 15"}],
  ],
  aa: [
    ['path', {d: "M3 18L8 6h1l5 12"}],
    ['line', {x1: "5", y1: "14", x2: "12", y2: "14"}],
    ['path', {d: "M15 18c0-2.5 1.5-4 3.5-4s3.5 1.5 3.5 4"}],
    ['line', {x1: "22", y1: "18", x2: "22", y2: "13"}],
  ],
  chevronDown: [
    ['polyline', {points: "6 9 12 15 18 9"}],
  ],
  externalLink: [
    ['path', {d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"}],
    ['polyline', {points: "15 3 21 3 21 9"}],
    ['line', {x1: "10", y1: "14", x2: "21", y2: "3"}],
  ],
  code: [
    ['polyline', {points: "16 18 22 12 16 6"}],
    ['polyline', {points: "8 6 2 12 8 18"}],
  ],
  fullscreen: [
    ['path', {d: "M8 3H5a2 2 0 0 0-2 2v3"}],
    ['path', {d: "M21 8V5a2 2 0 0 0-2-2h-3"}],
    ['path', {d: "M3 16v3a2 2 0 0 0 2 2h3"}],
    ['path', {d: "M16 21h3a2 2 0 0 0 2-2v-3"}],
  ],
  plus: [
    ['line', {x1: "12", y1: "5", x2: "12", y2: "19"}],
    ['line', {x1: "5", y1: "12", x2: "19", y2: "12"}],
  ],
} as const;

export function docDocsIcon(name: keyof typeof paths, size?: number) {
  return h('svg', {
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': name === 'aa' ? 1.8 : 2,
    'stroke-linecap': name === 'plus' || name === 'hamburger' ? undefined : 'round',
    'stroke-linejoin': name === 'plus' || name === 'hamburger' ? undefined : 'round', 'aria-hidden': true,
  }, paths[name].map(([tag, attributes]) => h(tag, {...attributes})));
}
