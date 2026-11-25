// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Skeleton, type SkeletonProps} from '@syntrofic/core/Skeleton';
import type {Fixture} from './storyCatalog';

function fixture(name: string, render: () => VNode): Fixture {
  return {name, view: defineComponent({name, setup: () => render})};
}

function skeleton(width: SkeletonProps['width'], height: SkeletonProps['height'], index?: number, radius?: SkeletonProps['radius']) {
  return h(Skeleton, {width, height, index, radius});
}

function dimension(value: unknown) {
  if (typeof value !== 'string') return value;
  const input = value.trim();
  if (!input) return undefined;
  return /^\d+(?:\.\d+)?$/.test(input) ? Number(input) : input;
}

const fixtures: readonly Fixture[] = [
  {name: 'Default', view: Skeleton, props: {width: '200', height: '20', radius: 3, index: 0},
    argOptions: {radius: ['none', 0, 1, 2, 3, 4, 'rounded']},
    fullscreenArgs: ['width', 'height', 'index'],
    argMappings: {width: dimension, height: dimension}},
  fixture('Shapes', () => h(HStack, {gap: 4, vAlign: 'center'}, {default: () => [
    skeleton(40, 40, undefined, 'rounded'),
    skeleton(100, 20, undefined, 3),
    skeleton(120, 32, undefined, 2),
    skeleton(80, 80, undefined, 'none'),
  ]})),
  fixture('StaggeredList', () => h(VStack, {gap: 2}, {
    default: () => [300, 280, 320, 260, 290].map((width, index) => skeleton(width, 16, index)),
  })),
  fixture('CardSkeleton', () => h(Card, {width: 320}, {
    default: () => h(VStack, {gap: 3}, {default: () => [
      h(HStack, {gap: 3, vAlign: 'center'}, {default: () => [
        skeleton(40, 40, 0, 'rounded'),
        h(VStack, {gap: 1}, {default: () => [skeleton(120, 14, 1), skeleton(80, 12, 2)]}),
      ]}),
      skeleton('100%', 14, 3),
      skeleton('90%', 14, 4),
      skeleton('75%', 14, 5),
    ]}),
  })),
  fixture('TableRowSkeleton', () => h(VStack, {gap: 2}, {
    default: () => Array.from({length: 4}, (_, row) => h(HStack, {key: row, gap: 4, vAlign: 'center'}, {
      default: () => [50, 180, 100, 80].map((width, column) => skeleton(width, 16, row * 4 + column)),
    })),
  })),
];

export default fixtures;
