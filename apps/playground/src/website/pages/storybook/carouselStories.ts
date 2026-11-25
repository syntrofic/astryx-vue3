// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Carousel, useSnapPaging, type CarouselHandle, type CarouselProps} from '@syntrofic/core/Carousel';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import type {Fixture} from './storyCatalog';
import {replayShiftWheel, replaySnapPaging} from './carouselStoryReplays';
import dark from './assets/samples/sample-dark-200x200.svg?no-inline';
import light from './assets/samples/sample-light-200x200.svg?no-inline';
import warm from './assets/samples/sample-warm-200x200.svg?no-inline';
import mixed from './assets/samples/sample-mixed-200x200.svg?no-inline';
import meadow from './assets/samples/sample-meadow-200x200.svg?no-inline';
import city from './assets/samples/sample-city-200x200.svg?no-inline';
import beach from './assets/samples/sample-beach-200x200.svg?no-inline';
import forest from './assets/samples/sample-forest-200x200.svg?no-inline';

const images = [
  {id: 1, src: dark, label: 'dark.jpg'},
  {id: 2, src: light, label: 'light.jpg'},
  {id: 3, src: warm, label: 'warm.jpg'},
  {id: 4, src: mixed, label: 'mixed.jpg'},
  {id: 5, src: meadow, label: 'nature.jpg'},
  {id: 6, src: city, label: 'city.jpg'},
  {id: 7, src: beach, label: 'ocean.jpg'},
  {id: 8, src: forest, label: 'forest.jpg'},
];

const features = [
  ['Design System', 'Component library'], ['Documentation', 'API reference'],
  ['Storybook', 'Visual testing'], ['Theme Config', 'Token overrides'],
  ['CLI Tools', 'Code generation'], ['Accessibility', 'ARIA patterns'],
] as const;
const colors = [
  '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#1abc9c', '#3498db',
  '#9b59b6', '#34495e', '#e84393', '#00cec9', '#6c5ce7', '#fdcb6e',
];

function carousel(props: CarouselProps, children: VNode[]) {
  return h(Carousel, props, {default: () => children});
}

function thumbnails(items = images, remove?: (id: number) => void) {
  return items.map(({id, src, label}) => h(Thumbnail, {
    key: id, src, alt: label, label, onRemove: remove ? () => remove(id) : undefined,
  }));
}

function caption(label: VNodeChild) {
  return h('p', {style: {
    fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: 'var(--spacing-2)',
    fontFamily: 'var(--font-family-body)',
  }}, [label]);
}

function frame(label: string, content: VNodeChild[], width = 400) {
  return h('div', {style: {maxWidth: width + 'px'}}, [caption(label), ...content]);
}

function feature(description: string, title?: string) {
  const text = {margin: 0, fontFamily: 'var(--font-family-body)'};
  return h(Card, {key: title ?? description, xstyle: {width: '160px', flexShrink: 0}}, {
    default: () => h('div', {style: {padding: 'var(--spacing-3)'}}, [
      title ? h('p', {style: {...text, fontSize: '14px', fontWeight: 600, color: 'var(--color-text-primary)'}}, title) : null,
      h('p', {style: {...text, fontSize: '12px', color: 'var(--color-text-secondary)'}}, description),
    ]),
  });
}

function story(
  name: string,
  setup: (attrs: Record<string, unknown>) => () => VNode,
  options: Partial<Fixture> = {},
): Fixture {
  return {
    name, ...options,
    view: defineComponent({
      name,
      inheritAttrs: false,
      setup(_props, {attrs}) {
        const render = setup(attrs);
        return () => h('div', {style: {
          backgroundColor: 'var(--color-background-body)', padding: 'var(--spacing-6)',
          fontFamily: 'var(--font-family-body)',
        }}, [render()]);
      },
    }),
  };
}

function photoStory(
  name: string,
  label: string,
  props: CarouselProps,
  options: {title?: string; width?: number; count?: number; play?: Fixture['play']} = {},
) {
  return story(name, attrs => () => frame(label, [
    carousel({...props, ...attrs}, thumbnails(images.slice(0, options.count ?? images.length))),
  ], options.width), {title: options.title, play: options.play});
}

const pagingModes = ['snap', 'paging', 'item'] as const;
function pagingExample(
  name: string,
  title: string,
  itemsPerView: 1 | 3,
  count: number,
  options: {rtl?: boolean; hasLoop?: boolean; play?: Fixture['play']} = {},
) {
  return story(name, attrs => {
    const paging = useSnapPaging(() => ({pages: attrs.mode === 'item' ? 'item' : 'view'}));
    return () => h('div', {
      dir: options.rtl ? 'rtl' : undefined, 'data-carousel-paging-mode': attrs.mode, style: {width: '300px'},
    }, [
      carousel({
        gap: itemsPerView === 1 ? 0 : 2,
        hasLoop: options.hasLoop && attrs.hasLoop === true,
        hasSnap: attrs.mode === 'snap' ? true : paging,
        ariaLabel: 'Numbered items',
      }, Array.from({length: count}, (_, index) => h('div', {
        key: index,
        'data-item': index,
        style: {
          display: 'flex', alignItems: 'center', justifyContent: 'center', height: '120px',
          width: itemsPerView === 1 ? '300px' : 'calc((300px - 2 * var(--spacing-2)) / 3)',
          borderRadius: 'var(--radius-element)', backgroundColor: 'var(--color-background-muted)',
          color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-body)', fontSize: '24px', fontWeight: 600,
        },
      }, String(index + 1)))),
    ]);
  }, {
    title, play: options.play, props: {mode: 'paging', ...(options.hasLoop && {hasLoop: false})},
    argOptions: {mode: pagingModes}, fullscreenArgs: options.hasLoop ? ['hasLoop'] : undefined,
  });
}

const fixtures: readonly Fixture[] = [
  photoStory('Default', 'Scroll or hover for arrows →', {gap: 1, ariaLabel: 'Photo thumbnails'}, {play: replayShiftWheel}),
  story('WithRemove', () => {
    const items = ref(images);
    return () => frame(items.value.length + ' attachments', [
      carousel({gap: 1, ariaLabel: 'Attached files'}, thumbnails(items.value, id => {
        items.value = items.value.filter(item => item.id !== id);
      })),
      items.value.length === 0 ? caption([
        'All removed. ', h('button', {type: 'button', onClick: () => { items.value = images; }}, 'Reset'),
      ]) : null,
    ]);
  }, {title: 'Thumbnails with Remove'}),
  photoStory('FewItems', 'No overflow — no fade, no buttons',
    {gap: 1, ariaLabel: 'Small gallery'}, {title: 'Few Items (No Overflow)', count: 3}),
  story('Cards', () => () => frame('Cards in a carousel', [
    carousel({gap: 2, hasSnap: true, ariaLabel: 'Feature cards'}, features.map(([title, desc]) => feature(desc, title))),
  ], 500), {title: 'Card Content'}),
  photoStory('NoButtons', 'Scroll only — no arrow buttons', {gap: 1, hasButtons: false, ariaLabel: 'Scroll-only gallery'}, {title: 'Without Buttons'}),
  photoStory('WithSnap', 'Snaps to items on scroll', {gap: 2, hasSnap: true, ariaLabel: 'Snapping gallery'}, {title: 'Scroll Snap'}),
  photoStory('LargeGap', 'gap=4 (16px)', {gap: 4, ariaLabel: 'Spaced gallery'}, {title: 'Large Gap'}),
  story('ColorSwatches', () => () => frame('Any content works as children', [
    carousel({gap: 1.5, ariaLabel: 'Color swatches'}, colors.map(color => h('div', {
      key: color, title: color,
      style: {width: '80px', height: '80px', borderRadius: 'var(--radius-element)', flexShrink: 0, backgroundColor: color},
    }))),
  ], 360), {title: 'Custom Content (Swatches)'}),
  photoStory('Loop', 'Next at the end wraps to the start — buttons stay active at both edges',
    {gap: 1, hasLoop: true, hasSnap: true, ariaLabel: 'Looping gallery'}, {title: 'Loop (Wrap-Around)'}),
  story('ImperativeControl', () => {
    const handle = ref<CarouselHandle | null>(null);
    return () => frame('External buttons driving the carousel through handleRef', [
      carousel({handleRef: handle, gap: 1, hasSnap: true, hasButtons: false, ariaLabel: 'Externally controlled gallery'}, thumbnails()),
      h('div', {style: {display: 'flex', gap: '8px', marginTop: '12px'}}, [
        h(Button, {label: 'Previous', variant: 'secondary', size: 'sm', onClick: () => handle.value?.scrollPrev()}),
        h(Button, {label: 'Next', variant: 'secondary', size: 'sm', onClick: () => handle.value?.scrollNext()}),
        h(Button, {label: 'Jump to first', variant: 'ghost', size: 'sm', onClick: () => handle.value?.scrollTo(0)}),
      ]),
    ]);
  }, {title: 'Imperative Control (handleRef)'}),
  photoStory('WithPadding', 'padding=3 puts the gutter inside the scroll area, and scroll-padding keeps snap points on the content edge',
    {gap: 1, padding: 3, hasSnap: true, ariaLabel: 'Padded gallery'}, {title: 'Inline Padding'}),
  photoStory('NarrowContainer', '240px container',
    {gap: 1, ariaLabel: 'Narrow gallery'}, {title: 'Narrow Container', width: 240}),
  story('LongTextItems', () => () => frame('One very long item among short ones, and a word with no break opportunity', [
    carousel({gap: 2, ariaLabel: 'Text items'}, [
      feature('Short'),
      feature('A much longer description that runs well past the width of its neighbours and has to wrap inside a fixed-width card without pushing the row out of shape.'),
      feature('Unbreakable: Donaudampfschiffahrtselektrizitaetenhauptbetriebswerkbauunterbeamtengesellschaft'),
    ]),
  ]), {title: 'Long Text Items'}),
  photoStory('SingleItem', 'One child: no overflow, no fade, no buttons',
    {gap: 1, ariaLabel: 'Single item'}, {title: 'Single Item', count: 1}),
  pagingExample('SnapPagingOneUp', 'Snap Paging: One Item per View', 1, 5),
  pagingExample('SnapPagingThreeUp', 'Snap Paging: Three Items per View', 3, 9, {hasLoop: true, play: replaySnapPaging}),
  pagingExample('SnapPagingPartialLastPage', 'Snap Paging: Partial Last Page', 3, 7),
  pagingExample('SnapPagingRightToLeft', 'Snap Paging: Right to Left', 3, 9, {rtl: true}),
];

export default fixtures;
