<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, useAttrs, useId, useTemplateRef} from 'vue';
import {cx, themeProps, type ClassInput} from '@syntrofic/core';
import {iconA11yProps} from './iconA11y';
import {iconColorStyles} from './colors';
import {opticalSize, variations} from './variations';
import type {IconShape, SVGIconProps} from './SVGIcon';
import './svgIcon.css';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<Pick<SVGIconProps, 'icon' | 'variation' | 'size' | 'color' | 'strokeWidth' | 'className'>>(), {
  variation: 'linear', size: 'md', color: 'primary',
});
const attrs = useAttrs();
const el = useTemplateRef<SVGSVGElement>('el');
defineExpose({el});
const uid = useId();

function split(shapes: IconShape[]) {
  return {
    fill: shapes.filter(shape => shape.role !== 'stroke'),
    stroke: shapes.filter(shape => shape.role === 'stroke'),
  };
}
const primary = computed(() => split(props.icon.primary));
const secondary = computed(() => split(props.icon.secondary ?? []));
const knockouts = computed(() => [...secondary.value.fill, ...secondary.value.stroke]);
const maskId = computed(() => props.variation === 'bold' && primary.value.fill.length && knockouts.value.length ? `${uid}-mask` : undefined);

function shapeAttrs(shape: IconShape) {
  return Object.fromEntries(Object.entries(shape.attrs).map(([name, value]) => [
    name.replace(/^(stroke|fill|clip)([A-Z])/, (_, prefix: string, next: string) => `${prefix}-${next.toLowerCase()}`),
    value,
  ]));
}
function renderLayer(shapes: IconShape[], prefix: 'primary' | 'secondary', strokeRole: boolean, mask?: string) {
  if (!shapes.length) return null;
  const token = `--icon-layer-${prefix}${strokeRole ? '-stroke-role' : ''}`;
  return h('g', {
    style: {
      fill: `var(${token}-fill)`,
      stroke: `var(${token}-stroke)`,
      opacity: `var(${token}-opacity)`,
      strokeWidth: strokeRole ? `var(${token}-width)` : 'var(--icon-stroke-width)',
      strokeLinecap: 'var(--icon-stroke-linecap)',
      strokeLinejoin: 'var(--icon-stroke-linejoin)',
    },
    mask: mask ? `url(#${mask})` : undefined,
  }, shapes.map((shape, key) => h(shape.type, {...shapeAttrs(shape), key})));
}
function knockoutShapes() {
  return knockouts.value.map((shape, key) => {
    const strokeRole = shape.role === 'stroke';
    return h(shape.type, {
      ...shapeAttrs(shape), key, fill: strokeRole ? 'none' : 'black', stroke: 'black',
      'stroke-width': strokeRole ? 'calc(var(--icon-stroke-width) + var(--icon-gap) * 2)' : 'var(--icon-gap)',
      'stroke-linecap': 'round', 'stroke-linejoin': 'var(--icon-gap-linejoin)',
    });
  });
}
function iconAttrs() {
  const {class: callerClass, style, ...rest} = attrs;
  const themed = themeProps('svg-icon', {variation: props.variation, size: props.size, color: props.color});
  return {
    ...themed,
    ...iconA11yProps(rest as Pick<SVGIconProps, 'aria-label' | 'aria-labelledby'>),
    ...rest,
    class: cx(themed.class, callerClass as ClassInput, props.className),
    style: [
      iconColorStyles[props.color], variations[props.variation], opticalSize[props.size], style,
      props.strokeWidth == null ? undefined : {'--icon-stroke-width': String(props.strokeWidth)},
    ],
  };
}
const Layers = () => [
  ...(maskId.value ? [h('defs', [h('mask', {id: maskId.value}, [
    h('rect', {width: '24', height: '24', fill: 'white'}),
    ...knockoutShapes(),
  ])])] : []),
  renderLayer(primary.value.fill, 'primary', false, maskId.value),
  renderLayer(primary.value.stroke, 'primary', true),
  ...(maskId.value ? [] : [
    renderLayer(secondary.value.fill, 'secondary', false),
    renderLayer(secondary.value.stroke, 'secondary', true),
  ]),
];
</script>

<template>
  <svg ref="el" xmlns="http://www.w3.org/2000/svg" :viewBox="icon.viewBox ?? '0 0 24 24'" v-bind="iconAttrs()">
    <Layers />
  </svg>
</template>
