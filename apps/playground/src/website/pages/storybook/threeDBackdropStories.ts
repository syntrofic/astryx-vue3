// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/3DChart/Backdrop in Astryx Storybook v0.7.17 (MIT).
import {computed, defineComponent, h, type PropType} from 'vue';
import {use3D, type ThreeDChartProps} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {threeDChart, threeDStory} from './threeDStoryHelpers';
import {sphere, torusKnot} from './threeDStoryShapes';

interface Paint {bg: string; dot: string}
const Backdrop = defineComponent({
  props: {colors: {type: Array as PropType<readonly Paint[]>, required: true}},
  setup(props) {
    const chart = use3D();
    const points = computed(() => {
      const {data, xKey, yKey, zKey, project, xDomain, yDomain, zDomain, normalize} = chart;
      return data.map((d, index) => ({
        ...project(normalize(d[xKey] as number, xDomain), normalize(d[yKey] as number, yDomain), normalize(d[zKey] as number, zDomain)),
        index,
      })).sort((a, b) => a.depth - b.depth);
    });
    return () => {
      const {width, height} = chart;
      const half = width / 2;
      const quad = props.colors.length === 4;
      const blockHeight = quad ? height / 2 : height;
      return h('g', [
        ...props.colors.map((paint, index) => h('rect', {
          key: index, x: index % 2 * half, y: Math.floor(index / 2) * blockHeight,
          width: half, height: blockHeight, fill: paint.bg,
        })),
        h('g', points.value.map(point => {
          const factor = 0.5 + (point.depth + 0.5) * 0.5;
          const colorIndex = (point.px < half ? 0 : 1) + (quad && point.py >= blockHeight ? 2 : 0);
          return h('circle', {key: point.index, cx: point.px, cy: point.py,
            r: 1.2 * factor, fill: props.colors[colorIndex]?.dot, 'fill-opacity': 0.65 * factor});
        })),
      ]);
    };
  },
});
function backdrop(name: string, generate: () => ThreeDChartProps['data'], autoRotate: number, colors: readonly Paint[]) {
  return threeDStory(name, () => {
    const data = generate();
    return () => h('div', {style: {borderRadius: '16px', overflow: 'hidden', maxWidth: '600px'}}, [
      threeDChart(data, () => h(Backdrop, {colors}), {height: 400, interactive: true, autoRotate}),
    ]);
  });
}
const stories: readonly Fixture[] = [
  backdrop('SplitDarkLight', () => sphere(2000), 0.15, [{bg: '#0A1317', dot: '#DFE2E5'}, {bg: '#F1F4F7', dot: '#0A1317'}]),
  backdrop('SplitBoldColors', () => torusKnot(2500), 0.2, [{bg: '#0064E0', dot: '#FFFFFF'}, {bg: '#E3193B', dot: '#FFFFFF'}]),
  backdrop('QuadSplit', () => sphere(2500), 0.15, [
    {bg: '#0064E0', dot: '#FFFFFF'}, {bg: '#E3193B', dot: '#FFFFFF'},
    {bg: '#FBCE03', dot: '#0A1317'}, {bg: '#0B991F', dot: '#FFFFFF'},
  ]),
];
export default stories;
