// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/ThreeDChart in Astryx Storybook v0.7.17 (MIT).
import {h, type VNode} from 'vue';
import {Heading, Text, VStack} from '@syntrofic/core';
import {ThreeDAxis, ThreeDBar, ThreeDGrid, ThreeDScatter, ThreeDSurface, useChartColors} from '@syntrofic/lab';
import {threeDChart, threeDStory} from './threeDStoryHelpers';
import type {Fixture} from './storyCatalog';

const scatterData = Array.from({length: 200}, () => ({
  x: Math.random() * 100,
  y: Math.random() * 100,
  z: Math.random() * 100,
}));

const barData = [
  {product: 0, region: 0, sales: 42},
  {product: 1, region: 0, sales: 58},
  {product: 2, region: 0, sales: 35},
  {product: 0, region: 1, sales: 65},
  {product: 1, region: 1, sales: 48},
  {product: 2, region: 1, sales: 72},
  {product: 0, region: 2, sales: 30},
  {product: 1, region: 2, sales: 55},
  {product: 2, region: 2, sales: 40},
];

const surfaceData: Record<string, unknown>[] = [];
for (let x = 0; x <= 20; x++) {
  for (let z = 0; z <= 20; z++) {
    const xn = x / 20,
      zn = z / 20;
    const y = Math.sin(xn * Math.PI * 2) * Math.cos(zn * Math.PI * 2) * 50 + 50;
    surfaceData.push({x, y: Math.round(y), z});
  }
}

function example(name: string, title: string, setup: () => () => VNode, description?: string) {
  return threeDStory(name, () => {
    const render = setup();
    return () => h(VStack, {gap: 4}, {default: () => [
      h(Heading, {level: 3}, {default: () => title}),
      description ? h(Text, {type: 'supporting', color: 'secondary'}, {default: () => description}) : null,
      render(),
    ]});
  });
}

const stories: readonly Fixture[] = [
  example('Scatter3D', '3D Scatter Plot', () => {
    const colors = useChartColors();
    return () => threeDChart(scatterData, () => [
      h(ThreeDGrid), h(ThreeDAxis), h(ThreeDScatter, {color: colors.categorical(1)[0]!, radius: 4}),
    ], {height: 400, interactive: true});
  }, '200 points. Drag to rotate. Depth encoded via size and opacity.'),
  example('Bar3D', '3D Bar Chart', () => {
    const colors = useChartColors();
    return () => threeDChart(barData, () => [
      h(ThreeDGrid, {divisions: 3}), h(ThreeDAxis), h(ThreeDBar, {color: colors.categorical(1)[0]!, barWidth: 0.12, barDepth: 0.12}),
    ], {xKey: 'product', yKey: 'sales', zKey: 'region', height: 400, interactive: true});
  }, 'Sales by product x region. Drag to rotate.'),
  example('Surface3D', '3D Surface', () => {
    const colors = useChartColors();
    return () => threeDChart(surfaceData, () => [
      h(ThreeDGrid), h(ThreeDAxis), h(ThreeDSurface, {colorRange: colors.sequential.blue(5)}),
    ], {height: 450, interactive: true});
  }, 'sin(x) * cos(z) surface. Drag to rotate. Color maps to height.'),
  example('Wireframe3D', '3D Wireframe', () => {
    const colors = useChartColors();
    return () => threeDChart(surfaceData, () => [
      h(ThreeDGrid), h(ThreeDSurface, {colorRange: colors.sequential.teal(5), wireframe: true}),
    ], {height: 450, interactive: true});
  }),
];
export default stories;
