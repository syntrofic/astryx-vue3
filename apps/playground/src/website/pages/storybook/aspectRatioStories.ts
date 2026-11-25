// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {AspectRatio, type AspectRatioProps} from '@syntrofic/core/AspectRatio';
import {Grid} from '@syntrofic/core/Grid';
import {HStack} from '@syntrofic/core/Layout';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';
import lake from './assets/samples/sample-lake-800x600.svg';
import square from './assets/samples/sample-snow-400x400.svg';
import smallBeach from './assets/samples/sample-beach-200x120.svg';
import forestGallery from './assets/samples/sample-forest-400x300.svg';
import lakeGallery from './assets/samples/sample-lake-400x300.svg';
import beachGallery from './assets/samples/sample-beach-400x300.svg';
import cityGallery from './assets/samples/sample-city-400x300.svg';
import desertGallery from './assets/samples/sample-desert-400x300.svg';
import snowGallery from './assets/samples/sample-snow-400x300.svg';

const gallery = [forestGallery, lakeGallery, beachGallery, cityGallery, desertGallery, snowGallery];
const ratios = [
  {ratio: 16 / 9, label: '16:9', caption: '16:9 (1.778) - Widescreen HD', width: 600},
  {ratio: 4 / 3, label: '4:3', caption: '4:3 (1.333) - Classic TV', width: 600},
  {ratio: 1, label: '1:1', caption: '1:1 (1.0) - Square', width: 300},
  {ratio: 3 / 2, label: '3:2', caption: '3:2 (1.5) - Classic 35mm Film', width: 600},
  {ratio: 21 / 9, label: '21:9', caption: '21:9 (2.333) - Ultrawide Cinematic', width: 1000},
];
const controls = {shape: ['rectangle', 'ellipse'], fit: ['none', 'cover', 'contain', 'center']} as const;
const radius = 'var(--radius-element)';
const surface = {padding: 'var(--spacing-4)', backgroundColor: 'var(--color-background-surface)'};
const column = {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'} as const;

function section(label: string, contents: VNode, maxWidth = 600) {
  return h('div', {style: {...surface, maxWidth: maxWidth + 'px'}}, [
    h(Text, {type: 'supporting', xstyle: {marginBlockEnd: 'var(--spacing-2)'}}, {default: () => label}),
    contents,
  ]);
}
function box(props: AspectRatioProps, renderChild: () => VNode) {
  return h(AspectRatio, {...props}, {default: renderChild});
}
function image(src: string, alt: string) {
  return h('img', {src, alt, style: {borderRadius: radius}});
}
function picture(props: AspectRatioProps, src: string, alt: string) {
  return box(props, () => image(src, alt));
}
function placeholder(label: string, type: 'body' | 'label' = 'label') {
  return h('div', {style: {
    width: '100%', height: '100%', backgroundColor: 'var(--color-background-body)', borderRadius: radius,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}, [h(Text, {type}, {default: () => label})]);
}
function diagram(ratio: number, label: string, type?: 'body' | 'label') {
  return box({ratio}, () => placeholder(label, type));
}
function photoStory(
  name: string, label: string, props: AspectRatioProps, src: string, alt: string, width?: number, hasControls = false,
) {
  const defaults = {shape: 'rectangle' as const, ...props};
  return story(name, attrs => () => {
    const {fit = defaults.fit, ...other} = attrs;
    const aspect: AspectRatioProps = {...defaults, ...other, fit: fit === 'none' ? undefined : fit as AspectRatioProps['fit']};
    return section(label, picture(aspect, src, alt), width);
  },
    hasControls ? {props: {...defaults}, argOptions: controls, fullscreenArgs: ['ratio', 'shape', 'fit']} : {});
}
function fixed(name: string, render: () => VNode) {
  return story(name, () => render);
}

export default [
  photoStory('Default', '16:9 Aspect Ratio (Default)', {ratio: 16 / 9, fit: 'cover'}, lake, '16:9 placeholder', 600, true),
  photoStory('Widescreen16x9', '16:9 - Standard widescreen (YouTube, TV)', {ratio: 16 / 9, fit: 'cover'}, lake, '16:9 widescreen'),
  photoStory('Classic4x3', '4:3 - Classic TV and photography', {ratio: 4 / 3, fit: 'cover'}, lake, '4:3 classic'),
  photoStory('Square1x1', '1:1 - Square (Instagram, avatars)', {ratio: 1, fit: 'cover'}, square, '1:1 square', 300),
  fixed('Ultrawide21x9', () => section('21:9 - Ultrawide cinematic', diagram(21 / 9, 'Ultrawide 21:9'), 1000)),
  photoStory('EllipseCircle', 'Ellipse at 1:1 — a circle (avatars, profile images)',
    {ratio: 1, shape: 'ellipse', fit: 'cover'}, square, 'Circular media', 300, true),
  photoStory('EllipseOval', 'Ellipse at 16:9 — an oval (respects the ratio)',
    {ratio: 16 / 9, shape: 'ellipse', fit: 'cover'}, lake, 'Oval media', 600, true),
  fixed('FitModes', () => h('div', {style: column}, [
    section('fit="cover" — fills the box, media is cropped',
      picture({ratio: 16 / 9, fit: 'cover'}, square, 'Cropped to fill')),
    section('fit="contain" — fills the box, media is letterboxed',
      picture({ratio: 16 / 9, fit: 'contain'}, square, 'Letterboxed to stay visible')),
    section('fit="center" — natural size, centered',
      picture({ratio: 16 / 9, fit: 'center'}, smallBeach, 'Natural size, centered')),
  ])),
  fixed('WithPlaceholderSkeleton', () => h('div', {style: column},
    [{ratio: 16 / 9, label: '16:9', width: 600}, {ratio: 1, label: '1:1', width: 300}].map(({ratio, label, width}) =>
      section(label + ' with loading skeleton', box({ratio}, () => h(Skeleton, {width: '100%', height: '100%'})), width)))),
  fixed('ResponsiveGrid', () => section('Responsive grid of aspect ratio boxes',
    h(Grid, {columns: {minWidth: 200}, gap: 4}, {default: () =>
      [...ratios, {ratio: 2 / 3, label: '2:3 Portrait'}].map(({ratio, label}) =>
        h('div', {key: label, style: {overflow: 'hidden'}}, [diagram(ratio, label)])),
    }), 1000)),
  fixed('AllRatiosComparison', () => h('div', {style: column}, ratios.map(({caption, ratio, label, width}) =>
    section(caption, diagram(ratio, label, 'body'), width)))),
  fixed('ImageGallery', () => section('Image gallery with consistent aspect ratios',
    h(Grid, {columns: 3, gap: 4}, {default: () =>
      gallery.map((src, index) => h(AspectRatio, {key: src, ratio: 4 / 3, fit: 'cover'}, {
        default: () => image(src, 'Gallery image ' + (index + 1)),
      })),
    }), 1000)),
  fixed('HeightDriven', () => section(
    'Sized from a fixed height. The box takes its width from the container by default, so a height constraint needs `width: auto` beside it for the ratio to drive the width.',
    h(HStack, {gap: 4, vAlign: 'start', wrap: 'wrap'}, {default: () =>
      [ratios[2]!, ratios[1]!, ratios[0]!].map(({ratio, label}) => h(AspectRatio, {
        key: label, ratio, fit: 'cover', xstyle: {height: '120px', width: 'auto'},
      }, {default: () => image(lake, label + ' at a fixed height')})),
    }), 1000)),
  photoStory('NarrowContainer', '240px container', {ratio: 16 / 9, fit: 'cover'}, lake, '16:9 in a narrow container', 240),
  fixed('EmptyAndLongContent', () => h('div', {style: column}, [
    section('Empty: no media, the box still holds its ratio', box({ratio: 16 / 9}, () => h('div', {style: {
      width: '100%', height: '100%', backgroundColor: 'var(--color-background-muted)', borderRadius: radius,
    }}))),
    section('Long content: the box clips rather than growing', box({ratio: 16 / 9, fit: 'contain'}, () => placeholder(
      'A caption long enough to run past the bottom edge of a 16:9 box, repeated so it cannot fit: the ratio is the contract and the container clips what does not fit inside it, rather than growing to accommodate the text and breaking the ratio it promised.',
      'body',
    ))),
  ])),
] satisfies readonly Fixture[];
