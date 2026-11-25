// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Blockquote in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import {Blockquote, Card, Section, Text, VStack, type BlockquoteProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const design = 'Design is not just what it looks like and feels like. Design is how it works.';
const future = 'The best way to predict the future is to invent it.';

function scene(content: () => VNode, narrow = false) {
  return h(Section, {variant: 'muted'}, {
    default: () => h(Card, {xstyle: narrow ? {maxWidth: '280px'} : undefined}, {default: content}),
  });
}

function quote(content: string | (() => VNodeChild), props?: BlockquoteProps) {
  return h(Blockquote, props, {default: typeof content === 'string' ? () => content : content});
}

function text(content: string, type: 'body' | 'supporting' = 'body') {
  return h(Text, {type}, {default: () => content});
}

function stack(content: () => VNode[], gap: 2 | 3 = 3) {
  return h(VStack, {gap}, {default: content});
}

function story(name: string, content: () => VNode, narrow?: boolean): Fixture {
  return {
    name,
    view: defineComponent({name: `Blockquote${name}`, setup: () => () => scene(content, narrow)}),
  };
}

const stories: readonly Fixture[] = [
  {
    name: 'Default',
    props: {children: design, cite: ''},
    fullscreenArgs: ['children', 'cite'],
    view: defineComponent({
      name: 'BlockquoteDefault',
      props: {children: {type: String, default: design}, cite: String},
      setup: props => () => scene(() => quote(props.children, {cite: props.cite})),
    }),
  },
  story('WithCitation', () => quote(design, {cite: 'Steve Jobs'})),
  story('InContent', () => stack(() => [
    text('In a 2003 interview, the importance of design thinking was emphasized:'),
    quote(design, {cite: 'Steve Jobs'}),
    text('This philosophy has guided product development for decades.'),
  ])),
  story('NestedContent', () => quote(() => [text(future), text('From a talk at PARC in 1971.', 'supporting')])),
  story('MultipleParagraphs', () => quote(() => stack(() => [
    text(future), text('People who are really serious about software should make their own hardware.'),
  ], 2), {cite: 'Alan Kay'})),
  story('PullQuoteWithXstyle', () => stack(() => [
    text('xstyle carries layout and type overrides onto the blockquote itself, with no wrapper element.'),
    quote(future, {cite: 'Alan Kay', xstyle: {
      fontSize: 'var(--text-large-size)', lineHeight: 'var(--text-large-leading)', marginBlock: 'var(--spacing-4)',
    }}),
  ])),
  story('LongContent', () => stack(() => [
    quote('A long quotation that runs past a single line, so the rule on the inline-start edge and the wrapped text stay aligned all the way down. Long attributions wrap the same way underneath.', {
      cite: 'A source with a notably long attribution line that has to wrap',
    }),
    quote('An unbroken token such as https://www.example.com/research/2026/design-systems/the-very-long-report-slug/appendix wraps instead of overflowing.'),
  ])),
  story('NarrowContainer', () => quote(design, {cite: 'Steve Jobs'}), true),
];

export default stories;
