// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {Carousel} from '@syntrofic/core/Carousel';
import type {Fixture} from './storyCatalog';
import {replayExposedOffscreenSlide, replayNextControlFocus} from './carouselStoryReplays';

const CarouselFixture = defineComponent({
  setup: () => () => h(Carousel, {
    'data-testid': 'carousel-a11y',
    hasLoop: true,
    hasSnap: true,
    'aria-label': 'Featured work',
    style: {width: '240px'},
  }, () => ['One', 'Two', 'Three', 'Four'].map(label => h('div', {
    key: label,
    style: {width: '180px', minWidth: '180px', height: '80px'},
  }, label))),
});

const cases = [
  ['ContainerLabelled', 'container-labelled'],
  ['SlideVisible', 'slide-visible'],
  ['SlideOffscreen', 'slide-offscreen'],
  ['ScrollerKeyboard', 'scroller-keyboard'],
  ['NextControlFocus', 'next-control-focus'],
] as const;

const fixtures: readonly Fixture[] = cases.map(([name, id]) => ({
  name,
  title: `Carousel — ${id}`,
  view: CarouselFixture,
  play: id === 'slide-offscreen' ? replayExposedOffscreenSlide
    : id === 'next-control-focus' ? replayNextControlFocus : undefined,
}));

export default fixtures;
