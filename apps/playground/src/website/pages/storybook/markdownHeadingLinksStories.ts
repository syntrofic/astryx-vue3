// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, Fragment, type VNodeChild} from 'vue';
import {Markdown as MarkdownStory} from '@syntrofic/core/Markdown';
import {createMarkdownHeadingLinks} from '@syntrofic/core/Markdown/plugins';
import type {Fixture} from './storyCatalog';
import {playHeadingLinks} from './markdownHeadingLinksStoryPlay';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const SOURCE = [
  '# Linkable headings',
  '',
  'Hover a heading area or move keyboard focus to reveal the `#` copy button. On a phone or tablet it stays visible. Activating it copies the full permalink without changing the current hash, scroll position, or page.',
  '',
  '> ## Nested heading',
  '',
  '## Read the [guide](https://example.com/guide)',
  '',
  '### Third-level heading',
  '',
  '#### Fourth-level heading',
  '',
  '##### Fifth-level heading',
  '',
  '###### Sixth-level heading',
  '',
  '## A narrow heading whose trailing control stays with its final text line',
  '',
  '## Ｈｅｌｌｏ Привет 你好 😄 １２３',
  '',
  '## Repeat',
  '',
  '## Repeat',
  '',
  '## Repeat-1',
].join('\n');

const ltrPlugins = [
  createMarkdownHeadingLinks({headingIdPrefix: 'heading-links-ltr'}),
];

const rtlPlugins = [
  createMarkdownHeadingLinks({headingIdPrefix: 'heading-links-rtl'}),
];

const compactPlugins = [
  createMarkdownHeadingLinks({headingIdPrefix: 'heading-links-compact'}),
];

const renderHeadingLinks = () =>
  h(Fragment, null, [
    h(MarkdownStory, {
      id: 'heading-links-ltr',
      plugins: ltrPlugins,
      children: SOURCE,
    }),
    h('section', {dir: 'rtl', 'aria-label': 'Right-to-left heading links'}, [
      h(MarkdownStory, {
        id: 'heading-links-rtl',
        plugins: rtlPlugins,
        children: '# عنوان قابل للربط\n\n## تفاصيل',
      }),
    ]),
    h('section', {'aria-label': 'Compact heading links'}, [
      h(MarkdownStory, {
        id: 'heading-links-compact',
        density: 'compact',
        plugins: compactPlugins,
        children: [
          '# Compact first-level heading',
          '## Compact second-level heading',
          '### Compact third-level heading',
          '#### Compact fourth-level heading',
          '##### Compact fifth-level heading',
          '###### Compact sixth-level heading',
          '###### Compact sixth-level heading',
        ].join('\n\n'),
      }),
    ]),
    h(
      'div',
      {
        'aria-hidden': 'true',
        style: {
          position: 'absolute',
          visibility: 'hidden',
          pointerEvents: 'none',
        },
      },
      [h(MarkdownStory, {id: 'heading-links-reference', children: SOURCE})],
    ),
  ]);

const stories: readonly Fixture[] = [
  {
    name: 'HeadingLinks',
    title: 'Heading links',
    view: storyView(renderHeadingLinks),
    play: playHeadingLinks,
  },
];
export default stories;
