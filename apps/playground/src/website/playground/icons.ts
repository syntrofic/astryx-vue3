// Copyright (c) Meta Platforms, Inc. and affiliates.
// Lucide glyph paths (ISC license) — the same icon set upstream's playground
// toolbar uses (lucide-react), re-rendered as Vue components.

/**
 * @file icons.ts
 * @output inline SVG icon components for the playground chrome
 * @position website/playground — toolbar/nav iconography.
 */
import {defineComponent, h, type PropType} from 'vue';

type GlyphChild = [tag: string, attrs: Record<string, string>];

function lucide(name: string, children: GlyphChild[]) {
  return defineComponent({
    name,
    props: {size: {type: [Number, String] as PropType<number | string>, default: 20}},
    setup: props => () =>
      h(
        'svg',
        {
          xmlns: 'http://www.w3.org/2000/svg',
          width: props.size,
          height: props.size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
          style: {display: 'block'},
        },
        children.map(([tag, attrs]) => h(tag, attrs)),
      ),
  });
}

const path = (d: string): GlyphChild => ['path', {d}];
const circle = (cx: number, cy: number, r: number): GlyphChild => [
  'circle',
  {cx: String(cx), cy: String(cy), r: String(r)},
];
const rect = (x: number, y: number, width: number, height: number, rx?: number): GlyphChild => [
  'rect',
  {
    x: String(x), y: String(y), width: String(width), height: String(height),
    ...(rx == null ? {} : {rx: String(rx)}),
  },
];
const line = (x1: number, y1: number, x2: number, y2: number): GlyphChild => [
  'line',
  {x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2)},
];
const polyline = (points: string): GlyphChild => ['polyline', {points}];

export const Code2Icon = lucide('Code2Icon', [
  path('m18 16 4-4-4-4'),
  path('m6 8-4 4 4 4'),
  path('m14.5 4-5 16'),
]);

export const PaletteIcon = lucide('PaletteIcon', [
  circle(12, 22, 1),
  circle(13.5, 6.5, 0.5),
  circle(17.5, 10.5, 0.5),
  circle(6.5, 10.5, 0.5),
  circle(10.5, 6.5, 0.5),
  path('M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z'),
]);

export const MonitorIcon = lucide('MonitorIcon', [
  rect(2, 3, 20, 14, 2),
  line(8, 21, 16, 21),
  line(12, 17, 12, 21),
]);

export const SmartphoneIcon = lucide('SmartphoneIcon', [
  rect(7, 2, 10, 20, 2),
  path('M12 18h.01'),
]);

export const MoonIcon = lucide('MoonIcon', [
  path('M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'),
]);

export const SunIcon = lucide('SunIcon', [
  circle(12, 12, 4),
  path('M12 2v2'),
  path('M12 20v2'),
  path('m4.93 4.93 1.41 1.41'),
  path('m17.66 17.66 1.41 1.41'),
  path('M2 12h2'),
  path('M20 12h2'),
  path('m6.34 17.66-1.41 1.41'),
  path('m19.07 4.93-1.41 1.41'),
]);

export const Maximize2Icon = lucide('Maximize2Icon', [
  polyline('15 3 21 3 21 9'),
  polyline('9 21 3 21 3 15'),
  line(21, 3, 14, 10),
  line(3, 21, 10, 14),
]);

export const Minimize2Icon = lucide('Minimize2Icon', [
  polyline('4 14 10 14 10 20'),
  polyline('20 10 14 10 14 4'),
  line(14, 10, 21, 3),
  line(3, 21, 10, 14),
]);

export const CrosshairIcon = lucide('CrosshairIcon', [
  circle(12, 12, 10),
  line(22, 12, 18, 12),
  line(6, 12, 2, 12),
  line(12, 6, 12, 2),
  line(12, 22, 12, 18),
]);

export const WandSparklesIcon = lucide('WandSparklesIcon', [
  path('m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.21 1.21 0 0 0 0-1.72'),
  path('m14 7 3 3'),
  path('M5 6v4'),
  path('M19 14v4'),
  path('M10 2v2'),
  path('M7 8H3'),
  path('M21 16h-4'),
  path('M11 3H9'),
]);

export const RotateCwIcon = lucide('RotateCwIcon', [
  path('M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8'),
  path('M21 3v5h-5'),
]);

export const CopyIcon = lucide('CopyIcon', [
  rect(8, 8, 14, 14, 2),
  path('M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'),
]);

export const CheckIcon = lucide('CheckIcon', [path('M20 6 9 17l-5-5')]);

export const DownloadIcon = lucide('DownloadIcon', [
  path('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'),
  polyline('7 10 12 15 17 10'),
  line(12, 15, 12, 3),
]);

export const ExternalLinkIcon = lucide('ExternalLinkIcon', [
  path('M15 3h6v6'),
  path('M10 14 21 3'),
  path('M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'),
]);

export const ChevronDownIcon = lucide('ChevronDownIcon', [
  polyline('6 9 12 15 18 9'),
]);

export const AstryxGlyphIcon = defineComponent({
  name: 'AstryxGlyphIcon',
  props: {size: {type: [Number, String] as PropType<number | string>, default: 24}},
  setup: props => () =>
    h(
      'svg',
      {
        width: props.size,
        height: props.size,
        viewBox: '0 0 24 24',
        fill: 'currentColor',
        'aria-hidden': 'true',
        style: {display: 'block'},
      },
      [
        h('path', {
          d: 'M12 2 2 7v10l10 5 10-5V7L12 2Zm0 2.3 7.74 3.87L12 12.04 4.26 8.17 12 4.3ZM4 9.9l7 3.5v7.2l-7-3.5V9.9Zm9 10.7v-7.2l7-3.5v7.2l-7 3.5Z',
        }),
      ],
    ),
});
