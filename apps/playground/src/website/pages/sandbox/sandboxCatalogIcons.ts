// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type FunctionalComponent} from 'vue';

const shapes = {
  wrench: [
    ['path', {d: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'}],
  ],
  palette: [
    ['circle', {cx: '13.5', cy: '6.5', r: '0.5', fill: 'currentColor'}],
    ['circle', {cx: '17.5', cy: '10.5', r: '0.5', fill: 'currentColor'}],
    ['circle', {cx: '8.5', cy: '7.5', r: '0.5', fill: 'currentColor'}],
    ['circle', {cx: '6.5', cy: '12', r: '0.5', fill: 'currentColor'}],
    ['path', {d: 'M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.5-.7 1.5-1.5 0-.4-.1-.7-.4-1-.3-.3-.4-.7-.4-1 0-.8.7-1.5 1.5-1.5H16c3.3 0 6-2.7 6-6 0-5.5-4.5-10-10-10z'}],
  ],
  sun: [
    ['circle', {cx: '12', cy: '12', r: '5'}],
    ['path', {d: 'M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42'}],
  ],
  moon: [
    ['path', {d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'}],
  ],
  home: [
    ['path', {d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'}],
    ['polyline', {points: '9 22 9 12 15 12 15 22'}],
  ],
  box: [
    ['path', {d: 'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z'}],
    ['polyline', {points: '3.27 6.96 12 12.01 20.73 6.96'}],
    ['line', {x1: '12', y1: '22.08', x2: '12', y2: '12'}],
  ],
  appWindow: [
    ['rect', {x: '2', y: '4', width: '20', height: '16', rx: '2'}],
    ['path', {d: 'M10 4v4'}],
    ['path', {d: 'M2 8h20'}],
    ['path', {d: 'M6 4v4'}],
  ],
  blocks: [
    ['rect', {x: '2', y: '2', width: '8.5', height: '8.5', rx: '1'}],
    ['rect', {x: '13.5', y: '2', width: '8.5', height: '8.5', rx: '1'}],
    ['rect', {x: '2', y: '13.5', width: '8.5', height: '8.5', rx: '1'}],
    ['rect', {x: '13.5', y: '13.5', width: '8.5', height: '8.5', rx: '1'}],
  ],
} as const;

function svg(name: keyof typeof shapes, props: Record<string, unknown>) {
  return h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true,
    ...props,
  }, shapes[name].map(([tag, attributes]) => h(tag, {...attributes})));
}
function catalogIcon(name: keyof typeof shapes): FunctionalComponent {
  const component: FunctionalComponent = (_, {attrs}) => svg(name, attrs);
  component.inheritAttrs = false;
  return component;
}

export const navIcons = {
  home: catalogIcon('home'), box: catalogIcon('box'), appWindow: catalogIcon('appWindow'),
  blocks: catalogIcon('blocks'), wrench: catalogIcon('wrench'), palette: catalogIcon('palette'),
};
export function headingIcon() {
  return svg('box', {width: 20, height: 20});
}
export function controlIcon(name: 'sun' | 'moon' | 'palette') {
  return svg(name, {width: 16, height: 16, style: {color: 'var(--color-icon-secondary)'}});
}
