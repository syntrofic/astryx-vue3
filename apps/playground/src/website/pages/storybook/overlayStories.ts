// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type CSSProperties, type VNodeChild} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent, VStack, type VStackProps} from '@syntrofic/core/Layout';
import {Overlay, useOverlay, type OverlayProps} from '@syntrofic/core/Overlay';
import {Spinner} from '@syntrofic/core/Spinner';
import {Heading, Text, type TextProps} from '@syntrofic/core/Text';
import lake from './assets/samples/sample-lake-800x450.svg?no-inline';
import beach from './assets/samples/sample-beach-800x450.svg?no-inline';
import city from './assets/samples/sample-city-800x450.svg?no-inline';
import canyon from './assets/samples/sample-canyon-1200x600.svg?no-inline';
import galleryLake from './assets/samples/sample-lake-400x400.svg?no-inline';
import galleryForest from './assets/samples/sample-forest-400x400.svg?no-inline';
import galleryBeach from './assets/samples/sample-beach-400x400.svg?no-inline';
import galleryCity from './assets/samples/sample-city-400x400.svg?no-inline';
import galleryDesert from './assets/samples/sample-desert-400x400.svg?no-inline';
import gallerySnow from './assets/samples/sample-snow-400x400.svg?no-inline';
import type {Fixture} from './storyCatalog';

const gallery = [
  [galleryLake, 'Mountain Lake'], [galleryForest, 'Forest Path'], [galleryBeach, 'Ocean Sunset'],
  [galleryCity, 'City Skyline'], [galleryDesert, 'Desert Dunes'], [gallerySnow, 'Snowy Peaks'],
] as const;
const page: CSSProperties = {backgroundColor: 'var(--color-background-body)', padding: 'var(--spacing-6)'};
const pictureStyle: CSSProperties = {objectFit: 'cover', width: '100%', height: '100%', display: 'block'};
const dropZone: CSSProperties = {
  minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center',
  border: '2px dashed var(--color-border)', borderRadius: '8px', padding: 'var(--spacing-4)',
};
const image = (src: string, alt: string, ratio = 16 / 9) =>
  h(AspectRatio, {ratio}, {default: () => h('img', {src, alt, style: pictureStyle})});
const overlay = (props: OverlayProps, child: VNodeChild) => h(Overlay, props, {default: () => child});
const width = (size: number, child: VNodeChild) => h('div', {style: {width: `${size}px`}}, [child]);
const stack = (props: VStackProps, children: VNodeChild[], style?: CSSProperties) =>
  h(VStack, {...props, style}, {default: () => children});
const text = (value: string, props: TextProps = {}) => h(Text, props, {default: () => value});
const muted = (value: string) => text(value, {type: 'supporting', color: 'secondary'});
const heading = (value: string, level: 3 | 4 = 3) => h(Heading, {level}, {default: () => value});
const ghost = (label: string) => h(Button, {label, variant: 'ghost'});
function fixture(name: string, setup: () => () => VNodeChild): Fixture {
  return {name, view: defineComponent({
    name: `OverlayStory${name}`,
    setup() {
      const render = setup();
      return () => h('div', {style: page}, [render()]);
    },
  })};
}
const fixed = (name: string, render: () => VNodeChild) => fixture(name, () => render);
const stories: readonly Fixture[] = [
  fixed('HoverOnImage', () => width(400, overlay({
    showOn: 'hover', align: 'center', content: ghost('Quick view'),
  }, image(lake, 'Product')))),
  fixed('BottomStrip', () => width(600, overlay({
    position: 'bottom', align: 'start', content: stack({gap: 1}, [
      heading('Gallery Collection'), muted('24 items · Updated today'),
    ]),
  }, image(canyon, 'Hero', 2)))),
  fixed('CardOverlay', () => overlay({showOn: 'hover', align: 'center', content: ghost('View Details')},
    h(Card, {width: 360}, {default: () => h(Layout, null, {content: () => h(LayoutContent, null, {default: () => stack({gap: 2}, [
      heading('Project Alpha'),
      text('A comprehensive design system for building internal tools with consistent, accessible interfaces.'),
      muted('Updated 2 hours ago · 12 contributors'),
    ])})})}))),
  fixed('HoverOrFocus', () => width(400, overlay({
    showOn: 'hover-or-focus', align: 'center', content: ghost('Edit'),
  }, image(beach, 'Photo')))),
  fixture('LoadingOverlay', () => {
    const isUploading = ref(false);
    return () => stack({gap: 4}, [
      h(Button, {label: isUploading.value ? 'Cancel upload' : 'Simulate upload', onClick: () => { isUploading.value = !isUploading.value; }}),
      overlay({isOpen: isUploading.value, scrim: 'light', align: 'center', content: stack({gap: 2, hAlign: 'center'}, [
        h(Spinner, {size: 'md'}), text('Uploading...', {weight: 'bold'}),
      ])}, image(city, 'Upload', 1)),
    ], {width: '300px'});
  }),
  fixed('GalleryGrid', () => h(Grid, {columns: 3, gap: 4}, {default: () => gallery.map(([src, title]) =>
    h(Overlay, {key: title, showOn: 'hover', position: 'bottom', align: 'start', content: text(title, {weight: 'bold'})},
      {default: () => image(src, title, 1)}))})),
  fixed('VideoThumbnail', () => width(400, overlay({showOn: 'hover', align: 'center',
    content: stack({gap: 2, hAlign: 'center'}, [text('▶', {weight: 'bold', size: 'lg'}), text('Introduction to Astryx', {weight: 'bold'})]),
  }, image(lake, 'Video')))),
  fixture('DisconnectedHover', () => {
    const disconnected = useOverlay({showOn: 'hover', position: 'bottom', align: 'start', content: heading('Featured Article', 4)});
    const setCard = (instance: unknown) => disconnected.containerRef((instance as {el?: HTMLElement} | null)?.el ?? null);
    return () => h(Card, {
      ...disconnected.containerProps, ref: setCard, width: 360,
      onMouseup: disconnected.containerProps.onMouseup, onMouseUp: undefined,
    }, {default: () => [
      h('div', {style: {position: 'relative'}}, [image(beach, 'Article'), disconnected.element.value]),
      stack({gap: 1}, [muted('Jan 15, 2026 · 5 min read'), muted('By Jane Author')], {padding: '16px'}),
    ]});
  }),
  fixture('DragAndDrop', () => {
    const isDragOver = ref(false);
    return () => stack({gap: 4}, [
      h(Button, {label: isDragOver.value ? 'Simulate drag leave' : 'Simulate drag enter', variant: 'secondary',
        onClick: () => { isDragOver.value = !isDragOver.value; }}),
      overlay({isOpen: isDragOver.value, align: 'center', content: stack({gap: 2, hAlign: 'center'}, [
        text('📁', {size: 'lg'}), text('Drop files here', {weight: 'bold'}),
      ])}, h('div', {style: dropZone}, [h('p', {style: {
        fontFamily: 'var(--font-family-body)', color: 'var(--color-text-secondary)',
      }}, 'Drop files here or click to browse')])),
    ], {width: '400px'});
  }),
  fixed('NoScrim', () => width(300, overlay({
    showOn: 'hover', scrim: false, align: 'center', content: ghost('♡'),
  }, image(city, 'Selected', 1)))),
];
export default stories;
