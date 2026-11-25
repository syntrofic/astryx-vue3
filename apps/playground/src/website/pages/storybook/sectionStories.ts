// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type PropType, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {HStack, Layout, LayoutContent, LayoutFooter, LayoutHeader, LayoutPanel, VStack} from '@syntrofic/core/Layout';
import {Section, type SectionProps, type SectionVariant} from '@syntrofic/core/Section';
import type {Fixture} from './storyCatalog';

const textStyle = {fontFamily: 'var(--font-family-body)', color: 'var(--color-text-primary)', margin: 0};
const secondaryStyle = {color: 'var(--color-text-secondary)', fontSize: '14px'};
const variants = ['section', 'transparent', 'muted'] as const;

function text(value: string, tag = 'p', secondary = false) {
  return h(tag, {style: secondary ? {...textStyle, ...secondaryStyle} : textStyle}, value);
}

function section(props: SectionProps, content: () => VNodeChild) {
  return h(Section, props, {default: content});
}

function surface(content: VNodeChild) {
  return h('div', {style: {backgroundColor: 'var(--color-background-surface)', padding: 'var(--spacing-6)'}}, [content]);
}

function group(children: VNodeChild[]) {
  return h('div', {style: {display: 'flex', gap: 'var(--spacing-6)', flexWrap: 'wrap'}}, children);
}

function sample(label: string, content: VNodeChild) {
  return h('div', [h('h4', {style: {
    ...textStyle, ...secondaryStyle, margin: '0 0 var(--spacing-2)',
  }}, label), content]);
}

function variation(label: string, props: SectionProps, description: string) {
  return sample(label, section(props, () => text(description)));
}

const paddingExamples: readonly [label: string, props: SectionProps, description: string][] = [
  ['padding=6 (all edges 24px)', {padding: 6}, 'The baseline: every edge takes the same spacing step.'],
  ['padding=6 + paddingBlockStart=2 (tight above)', {padding: 6, paddingBlockStart: 2},
    'Only the top edge moves to 8px. Both inline edges and the bottom edge stay at 24px — the shape you want under a sticky header.'],
  ['padding=6 + paddingBlockEnd=0 (flush bottom)', {padding: 6, paddingBlockEnd: 0},
    'The bottom edge goes to 0 so content can sit flush against a following section, with the inline inset preserved.'],
  ['paddingBlock=6 + paddingBlockEnd=1 (edge beats axis)', {paddingBlock: 6, paddingBlockEnd: 1},
    'paddingBlockEnd wins over paddingBlock on its own edge: 24px top, 4px bottom, inline padding from the theme default.'],
  ['padding=6 + paddingInlineStart=2 (tight leading edge)', {padding: 6, paddingInlineStart: 2},
    'Only the inline-start edge moves to 8px — the left edge in LTR, the right edge in RTL. The other three stay at 24px.'],
  ['one prop per edge (1 / 2 / 3 / 4)', {paddingInlineStart: 1, paddingInlineEnd: 2, paddingBlockStart: 3, paddingBlockEnd: 4},
    'All four edges resolved independently: 4px leading, 8px trailing, 12px top, 16px bottom.'],
];

const nestedExamples: readonly [label: string, outer: NonNullable<SectionProps['padding']>, inner: SectionProps, description: string][] = [
  ['padding=6 → nested (inherits 6)', 6, {},
    'Inner section inherits padding=6 from parent. Edge compensation and content inset should both use 24px.'],
  ['padding=6 → nested padding=2', 6, {padding: 2},
    "Inner section explicitly sets padding=2, overriding the parent's padding=6. Content inset is 8px."],
  ['padding=2 → nested (inherits 2)', 2, {},
    'Inner section inherits padding=2 from parent. Both edge compensation and content inset use 8px.'],
];

const bleedExamples = [
  ['Default (with padding)', undefined, 'Content with section padding'],
  ['Full Bleed (no padding)', 0, 'Content touches section edges'],
] as const;

const stories: readonly Fixture[] = [
  {name: 'Default', props: {variant: 'section', width: 300, height: undefined}, argOptions: {variant: variants},
    fullscreenArgs: ['width', 'height'], view: defineComponent({
      props: {variant: String as PropType<SectionVariant>, width: Number, height: Number},
      setup: props => () => surface(section(props, () => text(
        'A section with default padding. Sections are used to define distinct areas within a page.',
      ))),
    })},
  {name: 'Variants', view: () => surface(group([
    variation('section (default)', {variant: 'section', width: 200}, 'Surface background'),
    variation('muted', {variant: 'muted', width: 200}, 'Wash background'),
    variation('transparent', {variant: 'transparent', width: 200}, 'Transparent background'),
  ]))},
  {name: 'WithSimpleContent', view: () => surface(section({variant: 'muted', width: 320}, () =>
    h(VStack, {gap: 2}, {default: () => [
      text('Section Title', 'h3'), text('This section contains simple content without Layout. The container padding is applied automatically.', 'p', true),
    ]})))},
  {name: 'WithInnerLayout', view: () => surface(section({variant: 'muted', width: 350, height: 250}, () => h(Layout, null, {
    header: () => h(LayoutHeader, {hasDivider: true}, {default: () => text('Section with Layout', 'h3')}),
    content: () => h(LayoutContent, null, {default: () => text('When using Layout, the layout manages its own padding independently from the container padding.', 'p', true)}),
    footer: () => h(LayoutFooter, {hasDivider: true}, {default: () => h(HStack, {gap: 2, hAlign: 'end'}, {
      default: () => h(Button, {label: 'Action', variant: 'primary'}),
    })}),
  })))},
  {name: 'PageLayout', view: () => surface(section({variant: 'section', width: 600, height: 300}, () => h(Layout, null, {
    header: () => h(LayoutHeader, {hasDivider: true}, {default: () => h(VStack, {gap: 2}, {default: () => [
      text('Page Header', 'h2'), text('Welcome to the application', 'p', true),
    ]})}),
    start: () => h(LayoutPanel, {hasDivider: true, width: 150}, {default: () => text('Sidebar', 'h3')}),
    content: () => h(LayoutContent, null, {default: () => h(VStack, {gap: 2}, {default: () => [
      text('Main Content', 'h3'), text('This demonstrates how Layout can be used to create page layouts with header, sidebar, and content areas.', 'p', true),
    ]})}),
  })))},
  {name: 'FullBleed', view: () => {
    const examples = bleedExamples.map(([label, padding, description]) => {
      const content = section({variant: 'muted', width: 250, padding}, () => h('div', {
        style: {backgroundColor: 'rgba(0,100,200,0.2)', padding: '8px'},
      }, [text(description)]));
      return sample(label, content);
    });
    return surface(group(examples));
  }},
  {name: 'NestedPaddingInheritance', view: () => {
    const examples = nestedExamples.map(([label, outer, inner, description]) => {
      const content = section({variant: 'section', width: 350, padding: outer}, () =>
        section({variant: 'muted', ...inner}, () => text(description)));
      return sample(label, content);
    });
    return surface(group(examples));
  }},
  {name: 'AsymmetricPadding', view: () => surface(group(paddingExamples.map(([label, props, description]) =>
    variation(label, {variant: 'muted', width: 350, ...props}, description))))},
];

export default stories;
