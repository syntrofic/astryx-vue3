// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type VNode, type VNodeChild} from 'vue';
import type {LightboxCaption, LightboxMedia} from '@syntrofic/core/Lightbox';

export const longCaption =
  'A winding path through the forest, past the old mill and down to the river, where the trail turns back toward the village. In autumn the beeches along it turn copper, and on a clear morning you can see the church spire from the bridge before the path climbs the last hill home.';
const shortCaption =
  'A winding path through the forest, past the old mill and down to the river, where the trail turns back toward the village. In autumn the beeches along it turn copper, and on a clear morning you can see the church spire from the bridge.';
const head = longCaption.slice(0, -' home.'.length);
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Ccircle cx='8' cy='8' r='8' fill='white'/%3E%3C/svg%3E";
const firstParagraph = 'A winding path through the forest and past the mill to the river.';
const lastBlock = 'In autumn the beeches along it turn to copper.';
const dropCapBlock =
  'When autumn comes, the beeches along it turn to copper, and from the bridge you can see the spire.';

const endPadding = {paddingInlineEnd: '12px', borderInlineEnd: '12px solid transparent'};
const zeroMargin = {margin: 0};

function terminalImage(height: number) {
  return h('img', {
    width: 400, height, alt: '',
    src: `data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='${height}'%3E%3Crect width='400' height='${height}' fill='gray'/%3E%3C/svg%3E`,
  });
}

function withLastBlock(...children: VNodeChild[]): VNodeChild[] {
  return [h('p', {style: zeroMargin}, firstParagraph), ...children];
}

function generated(className: string, rule: string, tag: 'span' | 'p', text: string): VNode[] {
  return [h('style', rule), h(tag, {class: className}, text)];
}

interface CaptionCase {
  name: string;
  caption: () => LightboxCaption;
  label?: string;
}

export const captionCases: readonly CaptionCase[] = [
  {name: 'CaptionEndingInWideImage', label: 'Open wide-image caption', caption: () => [shortCaption, terminalImage(16)]},
  {name: 'CaptionEndingInTallImage', label: 'Open tall-image caption', caption: () => [shortCaption, terminalImage(120)]},
  {name: 'CaptionEndingInFlexRow', label: 'Open flex-row caption', caption: () => [
    shortCaption,
    h('div', {'data-caption-end-block': true, style: {display: 'flex', gap: '4px'}}, [h('span', 'Autumn'), h('span', 'River')]),
  ]},
  {name: 'CaptionEndingInClippedBlock', label: 'Open clipped-block caption', caption: () => [
    shortCaption, h('div', {'data-caption-end-block': true, style: {overflow: 'hidden'}}, 'Photo by the trail club'),
  ]},
  {name: 'CaptionEndingInShortBlock', label: 'Open short-block caption', caption: () => [
    shortCaption, h('div', {style: {height: '2px'}}),
  ]},
  {name: 'GalleryWithFlexRowCaptionFixture', caption: () => [
    head, h('span', {style: {display: 'flex', columnGap: '8px'}}, [h('span', 'home'), h('span', 'again.')]),
  ]},
  {name: 'GalleryWithClippedBlockCaptionFixture', caption: () => [
    head, h('span', {style: {display: 'block', overflow: 'hidden'}}, 'home again.'),
  ]},
  {name: 'GalleryWithParagraphCaptionFixture', caption: () => h('p', longCaption)},
  {name: 'GalleryWithCenteredParagraphCaptionFixture', caption: () => h('p', {style: {textAlign: 'center'}}, longCaption)},
  {name: 'GalleryWithImageCaptionFixture', caption: () => [
    `${longCaption} `, h('img', {src: icon, alt: '', width: 16, height: 16, style: {display: 'inline'}}),
  ]},
  {name: 'GalleryWithBlockImageCaptionFixture', caption: () => [
    `${longCaption} `, h('img', {src: icon, alt: '', width: 16, height: 16}),
  ]},
  {name: 'GalleryWithPaddedEndCaptionFixture', caption: () => [`${head} `, h('span', {style: endPadding}, 'home.')]},
  {name: 'GalleryWithMarginEndCaptionFixture', caption: () => [
    `${head} `, h('span', {style: {marginInlineEnd: '24px'}}, 'home.'),
  ]},
  {name: 'GalleryWithGeneratedContentCaptionFixture', caption: () => [
    h('style', '.lightbox-caption-fixture-icons::before, .lightbox-caption-fixture-icons::after { content: ""; display: inline-block; inline-size: 12px; block-size: 1em; }'),
    `${head} `, h('span', {class: 'lightbox-caption-fixture-icons'}, 'home.'),
  ]},
  {name: 'GalleryWithVisuallyHiddenCaptionFixture', caption: () => [
    longCaption, h('span', {style: {
      position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden',
      clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', borderWidth: 0,
    }}, ' Opens the photo in a new tab.'),
  ]},
  {name: 'GalleryWithParagraphGlyphCaptionFixture', caption: () => generated(
    'lightbox-caption-fixture-glyph', '.lightbox-caption-fixture-glyph::after { content: " \\2197"; }', 'p', longCaption,
  )},
  {name: 'GalleryWithParagraphWordsCaptionFixture', caption: () => generated(
    'lightbox-caption-fixture-words', '.lightbox-caption-fixture-words::after { content: " (see map)"; }', 'p', longCaption,
  )},
  {name: 'GalleryWithInlineBlockCaptionFixture', caption: () => [
    `${head} `, h('span', {style: {display: 'inline-block', paddingInline: '6px'}}, 'home.'),
  ]},
  {name: 'GalleryWithPaddedParagraphCaptionFixture', caption: () => h('p', {style: {paddingInlineStart: '64px'}}, longCaption)},
  {name: 'GalleryWithEndAlignedParagraphCaptionFixture', caption: () => h('p', {style: {textAlign: 'end'}}, [
    `${head} `, h('span', {style: endPadding}, 'home.'),
  ])},
  {name: 'GalleryWithClippedChipCaptionFixture', caption: () => [
    `${head} `, h('span', {style: {
      display: 'inline-block', maxInlineSize: '48px', overflow: 'hidden', whiteSpace: 'nowrap',
      textOverflow: 'ellipsis', verticalAlign: 'bottom',
    }}, 'home again.'),
  ]},
  {name: 'GalleryWithInlineWordsCaptionFixture', caption: () => [
    h('style', '.lightbox-caption-fixture-note::after { content: " (see map)"; }'),
    `${head} `, h('span', {class: 'lightbox-caption-fixture-note'}, 'home.'),
  ]},
  {name: 'GalleryWithContentsWordsCaptionFixture', caption: () => generated(
    'lightbox-caption-fixture-contents',
    '.lightbox-caption-fixture-contents { display: contents; } .lightbox-caption-fixture-contents::after { content: " (see map)"; }',
    'span', longCaption,
  )},
  {name: 'GalleryWithFloatCaptionFixture', caption: () => withLastBlock(h('p', {style: zeroMargin}, [
    h('span', {'aria-hidden': 'true', style: {float: 'inline-start', inlineSize: '64px', blockSize: '1em'}}), lastBlock,
  ]))},
  {name: 'GalleryWithInsideMarkerCaptionFixture', caption: () => withLastBlock(h('ul', {
    style: {margin: 0, paddingInlineStart: 0, listStylePosition: 'inside', listStyleType: '"Next: "'},
  }, [h('li', lastBlock)]))},
  {name: 'GalleryWithIndentedParagraphCaptionFixture', caption: () => withLastBlock(h('p', {
    style: {margin: 0, textIndent: '64px'},
  }, lastBlock))},
  {name: 'GalleryWithDropCapCaptionFixture', caption: () => withLastBlock(
    h('style', '.lightbox-caption-fixture-drop-cap::first-letter { float: left; font-size: 2.5em; line-height: 1; padding-inline-end: 4px; }'),
    h('p', {class: 'lightbox-caption-fixture-drop-cap', style: zeroMargin}, dropCapBlock),
  )},
  {name: 'GalleryWithJustifiedLastLineCaptionFixture', caption: () => h('p', {style: {textAlignLast: 'justify'}}, longCaption)},
  {name: 'GalleryWithOffsetEndCaptionFixture', caption: () => [
    `${head} `, h('span', {style: {position: 'relative', insetInlineStart: '48px'}}, 'home.'),
  ]},
  {name: 'GalleryWithBottomPaddedParagraphCaptionFixture', caption: () => h('p', {
    style: {paddingBlockEnd: '16px'},
  }, `${head} home again.`)},
  {name: 'GalleryWithBottomRuleParagraphCaptionFixture', caption: () => h('p', {
    style: {paddingBlockEnd: '16px', borderBlockEnd: '1px solid'},
  }, `${head} home again.`)},
  {name: 'GalleryWithTrailingBreakCaptionFixture', caption: () => [`${head} home again.`, h('br'), h('br')]},
  {name: 'GalleryWithTrailingEmptyInlineBlockCaptionFixture', caption: () => [
    `${longCaption} `, h('span', {style: {display: 'inline-block', inlineSize: '24px'}}),
  ]},
];

export function galleryCaptionMedia(entry: CaptionCase, forest: LightboxMedia, lake: LightboxMedia): LightboxMedia[] {
  return [
    {...forest, caption: entry.caption()},
    entry.label ? {...lake, caption: 'Morning fog'} : lake,
  ];
}
