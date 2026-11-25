// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';

const paths = {
  eye: [
    ['path', {d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"}],
    ['circle', {cx: "12", cy: "12", r: "3"}],
  ],
  code: [
    ['polyline', {points: "16 18 22 12 16 6"}],
    ['polyline', {points: "8 6 2 12 8 18"}],
  ],
  copy: [
    ['rect', {x: "9", y: "9", width: "13", height: "13", rx: "2", ry: "2"}],
    ['path', {d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"}],
  ],
  check: [
    ['polyline', {points: "20 6 9 17 4 12"}],
  ],
  desktop: [
    ['rect', {x: "2", y: "3", width: "20", height: "14", rx: "2", ry: "2"}],
    ['line', {x1: "8", y1: "21", x2: "16", y2: "21"}],
    ['line', {x1: "12", y1: "17", x2: "12", y2: "21"}],
  ],
  tablet: [
    ['rect', {x: "4", y: "2", width: "16", height: "20", rx: "2", ry: "2"}],
    ['line', {x1: "12", y1: "18", x2: "12.01", y2: "18"}],
  ],
  phone: [
    ['rect', {x: "5", y: "2", width: "14", height: "20", rx: "2", ry: "2"}],
    ['line', {x1: "12", y1: "18", x2: "12.01", y2: "18"}],
  ],
  sun: [
    ['circle', {cx: "12", cy: "12", r: "5"}],
    ['line', {x1: "12", y1: "1", x2: "12", y2: "3"}],
    ['line', {x1: "12", y1: "21", x2: "12", y2: "23"}],
    ['line', {x1: "4.22", y1: "4.22", x2: "5.64", y2: "5.64"}],
    ['line', {x1: "18.36", y1: "18.36", x2: "19.78", y2: "19.78"}],
    ['line', {x1: "1", y1: "12", x2: "3", y2: "12"}],
    ['line', {x1: "21", y1: "12", x2: "23", y2: "12"}],
    ['line', {x1: "4.22", y1: "19.78", x2: "5.64", y2: "18.36"}],
    ['line', {x1: "18.36", y1: "5.64", x2: "19.78", y2: "4.22"}],
  ],
  moon: [
    ['path', {d: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"}],
  ],
  sidebar: [
    ['rect', {x: "3", y: "3", width: "18", height: "18", rx: "2", ry: "2"}],
    ['line', {x1: "9", y1: "3", x2: "9", y2: "21"}],
  ],
  chevron: [
    ['polyline', {points: "6 9 12 15 18 9"}],
  ],
} as const;

export function previewIcon(name: keyof typeof paths) {
  return h('svg', {
    width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true,
  }, paths[name].map(([tag, attributes]) => h(tag, {...attributes})));
}
