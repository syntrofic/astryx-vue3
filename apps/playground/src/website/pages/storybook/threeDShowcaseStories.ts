// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/3DChart/PopArt in Astryx Storybook v0.7.17 (MIT).
import {h, type CSSProperties, type VNode} from 'vue';
import {MediaTheme} from '@syntrofic/core/theme';
import {ThreeDScatter, ThreeDScatterGL} from '@syntrofic/lab';
import {threeDChart, threeDStory} from './threeDStoryHelpers';
import {heart, kleinBottle, seashell, sphere, star, teapot, tree} from './threeDStoryShapes';
import type {Fixture} from './storyCatalog';

const bright: readonly {bg: string; mode: 'dark' | 'light'}[] = [
  {bg: '#0064E0', mode: 'dark'}, {bg: '#E3193B', mode: 'dark'}, {bg: '#FBCE03', mode: 'light'},
  {bg: '#6B1EFD', mode: 'dark'}, {bg: '#0B991F', mode: 'light'}, {bg: '#EB6E00', mode: 'light'},
];
const dark = ['#1a1a2e', '#16213e', '#0f3460', '#1b1b2f', '#162447', '#1f1f38'];
const labelStyle: CSSProperties = {
  padding: '6px 12px', fontSize: '11px', fontWeight: 500, color: 'var(--color-text-primary)',
  textAlign: 'center', letterSpacing: '0.05em', textTransform: 'uppercase',
};
const comparisonStyle: CSSProperties = {display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: '12px', maxWidth: '780px'};
function gallery(name: string, darkMode: boolean) {
  return threeDStory(name, () => {
    const shapes = [
      {data: teapot(3000), label: 'Teapot', az: 30, el: 25},
      {data: heart(2500), label: 'Heart', az: 0, el: 15},
      {data: seashell(3000), label: 'Seashell', az: 45, el: 30},
      {data: kleinBottle(2500), label: 'Klein Bottle', az: 50, el: 25},
      {data: star(2500), label: 'Star', az: 30, el: 35},
      {data: tree(3000), label: 'Tree', az: 35, el: 15},
    ];
    return () => h('div', {style: {...comparisonStyle, gridTemplateColumns: 'repeat(3,minmax(0,1fr))'}}, shapes.map((shape, index) => {
      const {bg, mode} = darkMode ? {bg: dark[index], mode: 'dark' as const} : bright[index]!;
      return h(MediaTheme, {key: shape.label, mode}, {
        default: () => h('div', {style: {background: bg, borderRadius: '16px', overflow: 'hidden', display: 'flex', flexDirection: 'column'}}, [
          h('div', {style: {flex: 1, padding: '4px'}}, [
            threeDChart(shape.data, () => h(ThreeDScatterGL, {color: mode === 'dark' ? '#DFE2E5' : '#0A1317', size: 1.5, opacity: 0.6}), {
              height: 220, azimuth: shape.az, elevation: shape.el, interactive: true, autoRotate: 0.3,
            }),
          ]),
          h('div', {style: labelStyle}, shape.label),
        ]),
      });
    }));
  });
}
const debugPoints = [
  {x: 0, y: 0, z: 0}, {x: 1, y: 0, z: 0}, {x: 0, y: 1, z: 0}, {x: 0, y: 0, z: 1},
  {x: 1, y: 1, z: 0}, {x: 1, y: 0, z: 1}, {x: 0, y: 1, z: 1}, {x: 1, y: 1, z: 1},
  {x: 0.5, y: 0.5, z: 0.5},
];
const singlePoint = [{x: 0.5, y: 0.5, z: 0.5}];
const svg = (radius: number, opacity: number) => h(ThreeDScatter, {color: '#E3193B', radius, opacity});
const gl = (size: number, opacity: number) => h(ThreeDScatterGL, {color: '#0064E0', size, opacity});
const stories: readonly Fixture[] = [
  gallery('Gallery', false),
  gallery('DarkGallery', true),
  threeDStory('SVGvsWebGL', () => {
    const data = sphere(2000);
    const comparisons: readonly [string, () => VNode][] = [
      ['SVG (ThreeDScatter)', () => h(ThreeDScatter, {color: '#DFE2E5', radius: 1.5, opacity: 0.85})],
      ['WebGL (ThreeDScatterGL)', () => h(ThreeDScatterGL, {color: '#DFE2E5', size: 3, opacity: 0.85})],
    ];
    return () => h('div', {style: comparisonStyle}, comparisons.map(([label, mark]) => {
      return h('div', {key: label, style: {background: '#0064E0', borderRadius: '16px', overflow: 'hidden'}}, [
        h(MediaTheme, {mode: 'dark'}, {default: () => [
          h('div', {style: labelStyle}, label),
          threeDChart(data, mark, {height: 300, azimuth: 30, elevation: 20, interactive: true, autoRotate: 0.3}),
        ]}),
      ]);
    }));
  }),
  threeDStory('DebugProjection', () => () => h('div', {style: comparisonStyle}, [
    {label: 'SVG', color: '#d00000', mark: () => svg(6, 1)},
    {label: 'WebGL', color: 'blue', mark: () => gl(12, 1)},
  ].map(({label, color, mark}) => h('div', {key: label, style: {border: `1px solid ${color}`, borderRadius: '8px', overflow: 'hidden'}}, [
    h('div', {style: {padding: '4px 8px', fontSize: '11px', fontWeight: 600, color}}, label),
    threeDChart(debugPoints, mark, {height: 300, azimuth: 35, elevation: 25}),
  ])))),
  threeDStory('DebugOverlay', () => () => h('div', {style: {border: '1px solid #ccc', borderRadius: '8px', maxWidth: '500px'}}, [
    h('div', {style: {padding: '4px 8px', fontSize: '11px'}}, 'Red = SVG, Blue = WebGL. If Tier 1 holds, they overlap perfectly.'),
    threeDChart(debugPoints, () => [svg(8, 0.8), gl(8, 0.8)], {height: 400, azimuth: 35, elevation: 25}),
  ])),
  threeDStory('DebugSizeOpacity', () => {
    function cell(label: string, marks: () => VNode[]) {
      return h('div', {key: label, style: {border: '1px solid #eee', borderRadius: '6px', width: '120px', textAlign: 'center'}}, [
        h('div', {style: {fontSize: '9px', color: 'var(--color-text-secondary)'}}, label),
        threeDChart(singlePoint, marks, {height: 120, azimuth: 0, elevation: 0}),
      ]);
    }
    function row(opacity: number, solo: boolean) {
      return h('div', {style: {display: 'flex', gap: '4px'}}, [
        ...(solo ? [cell('SVG 16', () => [svg(8, opacity)]), cell('GL 16', () => [gl(16, opacity)])] : []),
        cell('SVG on GL', () => [gl(16, opacity), svg(8, opacity)]),
        cell('GL on SVG', () => [svg(8, opacity), gl(16, opacity)]),
      ]);
    }
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '700px'}}, [
      h('div', {style: {fontSize: '11px', fontWeight: 500}}, 'Size 16, α=1.0 — SVG only | GL only | SVG on GL | GL on SVG'),
      row(1, true),
      h('div', {style: {fontSize: '11px', fontWeight: 500}}, 'Size 16, α=0.5'),
      row(0.5, false),
    ]);
  }),
];

export default stories;
