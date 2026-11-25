// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNodeChild} from 'vue';
import {Grid, GridSpan} from '@syntrofic/core/Grid';
import {VStack} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {Heading, Text} from '@syntrofic/core/Text';
import {MediaTheme} from '@syntrofic/core/theme';
import beach from './gridMasonryStoryAssets/sample-beach-600x400.svg?no-inline';
import canyon from './gridMasonryStoryAssets/sample-canyon-600x800.svg?no-inline';
import city from './gridMasonryStoryAssets/sample-city-600x600.svg?no-inline';
import forest from './gridMasonryStoryAssets/sample-forest-600x900.svg?no-inline';
import meadow from './gridMasonryStoryAssets/sample-meadow-600x700.svg?no-inline';
import './gridMasonryStory.css';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const images = [
  {src: canyon, title: 'Going places', category: 'Travel'},
  {src: beach, title: 'Making memories', category: 'Home'},
  {src: city, title: 'Seeing things', category: 'Lifestyle'},
  {src: forest, title: 'Sharing ideas', category: 'Lifestyle'},
  {src: meadow, title: 'Being free', category: 'Nature'},
] as const;
type Image = typeof images[number];
type GalleryTile = readonly [image: Image, rows: number, columns?: number];

function card(image: Image, showOverlay: boolean) {
  return h('div', {class: 'grid-masonry-story__card'}, [
    h('img', {src: image.src, alt: image.title, class: 'grid-masonry-story__image'}),
    h('span', {class: 'grid-masonry-story__tag'}, image.category),
    h('div', {class: ['grid-masonry-story__caption', {'grid-masonry-story__caption--always': showOverlay}]}, [
      h(MediaTheme, {mode: 'dark'}, {default: () => h(VStack, {gap: 1}, {
        default: () => h(Text, {type: 'label'}, {default: () => image.title}),
      })}),
    ]),
  ]);
}
function gallery(name: string, heading: string, description: () => VNodeChild, options: {columns: number; rowHeight: number},
  tiles: readonly GalleryTile[], showOverlay = false) {
  return story(name, () => () => h(Section, {variant: 'muted', padding: 6}, {default: () =>
    h(VStack, {gap: 5}, {default: () => [
      h(VStack, {gap: 2}, {default: () => [
        h(Heading, {level: 2}, {default: () => heading}),
        h(Text, {type: 'body'}, {default: description}),
      ]}),
      h(Grid, {...options, gap: 3}, {default: () => tiles.map(([image, rows, columns], index) =>
        h(GridSpan, {key: index, columns, rows}, {default: () => card(image, showOverlay)}),
      )}),
    ]}),
  }));
}
const [going, making, seeing, sharing, free] = images;
export default [
  gallery('MasonryGallery', 'Mixed Gallery', () =>
    'A masonry-style gallery using CSS Grid row spans. Each item spans a different number of rows to create a staggered, Pinterest-like layout.',
  {columns: 3, rowHeight: 80}, [[going, 4], [making, 2], [seeing, 2], [sharing, 4], [free, 3], [going, 3]]),
  gallery('DenseMasonry', 'Dense Masonry', () => [
    'A 4-column layout with ', h('code', 'rowHeight=60'),
    '. Each item gets a different row span for natural visual rhythm.',
  ], {columns: 4, rowHeight: 60}, [
    [seeing, 4], [going, 3], [sharing, 5], [free, 3], [making, 3], [free, 4], [going, 2],
    [seeing, 4], [sharing, 3], [making, 5], [free, 3], [going, 4],
  ], true),
  gallery('FeaturedMasonry', 'Featured Masonry', () =>
    'Combines column spans and row spans for a featured hero layout. The primary image spans 2 columns × 5 rows.',
  {columns: 3, rowHeight: 70}, [[seeing, 5, 2], [going, 3], [making, 2], [sharing, 3], [free, 3], [making, 3]], true),
] satisfies readonly Fixture[];
