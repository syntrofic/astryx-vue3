// Copyright (c) Meta Platforms, Inc. and affiliates.
// Heroicons 2.2.0 path data, MIT notice in tabBarStorySupport.ts.
import {h} from 'vue';

function glyph(paths: readonly string[]) {
  return () => h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
    'aria-hidden': 'true',
  }, paths.map(d => h('path', {d, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})));
}

export const CheckCircleIcon = glyph([
  'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
]);
export const InformationCircleIcon = glyph([
  'm11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z',
]);
export const CalendarIcon = glyph([
  'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5',
]);
export const TagIcon = glyph([
  'M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z',
  'M6 6h.008v.008H6V6Z',
]);
