// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/Outline in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, ref, type CSSProperties, type VNode} from 'vue';
import {
  Badge, Heading, Markdown, Outline, Text, useOutlineFromDOM, useOutlineFromMarkdown, type OutlineItem,
} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';

const items: OutlineItem[] = [
  {id: 'overview', label: 'Overview', level: 2},
  {id: 'installation', label: 'Installation', level: 2},
  {id: 'theming', label: 'Theming', level: 2},
  {id: 'tokens', label: 'Tokens', level: 3},
  {id: 'component-overrides', label: 'Component overrides', level: 3},
  {id: 'accessibility', label: 'Accessibility', level: 2},
];
const longLabels: OutlineItem[] = [
  {id: 'long-overview', label: 'An overview of every setting the workspace administrator can change', level: 2},
  {id: 'long-installation', label: 'Installing the package in a monorepo with several build targets', level: 3},
  {id: 'long-short', label: 'Short', level: 2},
];
const deepItems: OutlineItem[] = [
  {id: 'chapter-1', label: 'Chapter 1', level: 1},
  {id: 'section-1-1', label: 'Section 1.1', level: 2},
  {id: 'subsection-1-1-1', label: 'Subsection 1.1.1', level: 3},
  {id: 'subsection-1-1-2', label: 'Subsection 1.1.2', level: 3},
  {id: 'section-1-2', label: 'Section 1.2', level: 2},
  {id: 'chapter-2', label: 'Chapter 2', level: 1},
  {id: 'section-2-1', label: 'Section 2.1', level: 2},
];

const markdown = `## Overview

Astryx gives teams a consistent foundation for internal product surfaces.

## Installation

Install the package and wrap the app in an Theme provider.

### Package setup

Import components from their component subpaths for clear ownership.

### Theme setup

Use a built theme in production so component overrides are present at first paint.

## Accessibility

Components include semantic roles, labels, and focus behavior where applicable.`;
const PlainHeading = defineComponent({
  props: {level: {type: Number, required: true}, id: String},
  setup: (props, {slots}) => () => h(`h${props.level}`, {id: props.id}, slots.default?.()),
});
const documentDescriptions: Record<string, string> = {
  overview: 'Astryx components provide consistent interaction, styling, and theme behavior for internal tools.',
  installation: 'Install the package, wrap the app with Theme, and import components from their subpaths.',
  theming: 'Themes define semantic tokens and component overrides without changing app code.',
  tokens: 'Use semantic color, spacing, typography, radius, elevation, and motion tokens.',
  'component-overrides': 'Component overrides target the stable Astryx selector surface emitted by each component: astryx-* classes plus data-* prop reflections.',
  accessibility: 'Components include landmark, keyboard, focus, and ARIA behavior where applicable.',
};

function story(name: string, setup: () => () => VNode): Fixture {
  return {name, view: defineComponent({name: `Outline${name}`, setup})};
}
// This preview stores its own route in the hash. An example with no
// document headings must keep the demo open when a user follows a link.
function keepDemoOpen(event: MouseEvent) {
  const target = event.target as Element | null;
  const link = target?.closest('a[href^="#"]');
  const id = link?.getAttribute('href')?.slice(1);
  if (id && !link?.ownerDocument.getElementById(id)) event.preventDefault();
}

function argsStory(name: string, props: Fixture['props'], width?: string): Fixture {
  return {
    name,
    view: defineComponent({
      name: `Outline${name}`,
      inheritAttrs: false,
      setup: (_, {attrs}) => () => {
        const outline = h(Outline, {items, ...attrs, onClick: keepDemoOpen});
        return width ? h('div', {style: {width}}, [outline]) : outline;
      },
    }),
    props: {label: undefined, activeId: undefined, density: 'default', ...props},
    argOptions: {density: ['default', 'compact']},
    fullscreenArgs: ['label', 'activeId'],
  };
}
function columns(content: VNode, navigation: VNode[]) {
  return h('div', {style: {
    display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 220px', gap: '32px', maxWidth: '960px',
  }}, [content, ...navigation]);
}
function aside(content: VNode[], sticky = true) {
  return h('aside', {style: {alignSelf: 'start', ...(sticky ? {position: 'sticky', top: '24px'} : {})}}, content);
}
function heading(item: OutlineItem, style?: CSSProperties) {
  return h(Heading, {id: item.id, level: item.level === 2 ? 2 : 3, style}, {default: () => item.label});
}
function text(value: string) {
  return h(Text, {type: 'body'}, {default: () => value});
}
function htmlHeading(level: 2 | 3, id: string, label: string) {
  return h(Heading, {level, id}, {default: () => label});
}
function paragraph(item: OutlineItem) {
  return [h(`h${item.level}`, {id: item.id}, item.label), h('p', documentDescriptions[item.id])];
}
const headerHeight = 48;
const stories: readonly Fixture[] = [
  argsStory('Basic', {items}),
  argsStory('Empty', {items: []}),
  argsStory('LongLabels', {items: longLabels, activeId: 'long-installation'}, '200px'),
  argsStory('Controlled', {items, activeId: 'tokens'}),
  argsStory('Compact', {items, activeId: 'installation', density: 'compact'}),
  story('WithDocument', () => () => columns(
    h('article', {style: {display: 'grid', gap: '24px'}}, [
      h('section', paragraph(items[0]!)),
      h('section', paragraph(items[1]!)),
      h('section', items.slice(2, 5).flatMap(paragraph)),
      h('section', paragraph(items[5]!)),
    ]),
    [aside([h(Outline, {items})])],
  )),
  story('ExtractFromMarkdown', () => {
    const headings = useOutlineFromMarkdown(markdown);
    return () => columns(
      h(Markdown, {children: markdown, components: {heading: PlainHeading}}),
      [aside([h(Outline, {items: headings.value})])],
    );
  }),
  story('ExtractFromHTML', () => {
    const article = ref<HTMLElement | null>(null);
    const headings = useOutlineFromDOM(article);
    return () => columns(h('article', {ref: article, style: {display: 'grid', gap: '24px'}}, [
      h('section', [
        htmlHeading(2, 'account-settings', 'Account settings'),
        text('Manage profile, authentication, and workspace preferences.'),
        h('div', {style: {display: 'flex', gap: '8px', marginTop: '12px'}}, [
          h(Badge, {variant: 'success', label: 'Active'}), h(Badge, {variant: 'neutral', label: 'Workspace'}),
        ]),
      ]),
      h('section', [
        htmlHeading(2, 'notifications', 'Notifications'),
        text('Choose which product events should notify the team.'),
        htmlHeading(3, 'email-alerts', 'Email alerts'),
        text('Use email for low-frequency summaries and approvals.'),
        htmlHeading(3, 'push-alerts', 'Push alerts'),
        text('Use push for time-sensitive updates and incidents.'),
      ]),
      h('section', [htmlHeading(2, 'billing', 'Billing'), text('Review invoices, payment methods, and usage limits.')]),
    ]), [aside([h(Outline, {items: headings.value})])]);
  }),
  story('DeepNesting', () => () => h('div', {style: {width: '240px'}}, [
    h(Outline, {items: deepItems, activeId: 'subsection-1-1-1', onClick: keepDemoOpen}),
  ])),
  story('ScrollSpy', () => {
    const pane = ref<HTMLDivElement | null>(null);
    return () => columns(h('div', {ref: pane, tabindex: 0, role: 'region', 'aria-label': 'Article content', style: {
      overflowY: 'auto', height: '360px', border: '1px solid rgba(128,128,128,0.3)', borderRadius: '8px', position: 'relative',
    }}, [
      h('div', {style: {
        position: 'sticky', top: 0, height: `${headerHeight}px`, boxSizing: 'border-box', padding: '0 16px',
        display: 'flex', alignItems: 'center', background: 'var(--color-surface, #fff)',
        borderBottom: '1px solid rgba(128,128,128,0.3)', zIndex: 1,
      }}, [h(Badge, {label: `Sticky header (${headerHeight}px)`})]),
      h('div', {style: {padding: '0 16px 16px'}}, items.map(item => h('section', {key: item.id}, [
        heading(item, {scrollMarginTop: '8px'}),
        h(Text, null, {default: () => "Scroll the pane. The outline tracks the pane's scroll position, not the window's."}),
        h('div', {style: {height: '160px'}}),
      ]))),
    ]), [aside([h(Outline, {items, scrollContainerRef: pane, offset: headerHeight})], false)]);
  }),
  story('NavigateCallbacks', () => {
    const status = ref('idle');
    const flashId = ref<string | null>(null);
    return () => columns(h('article', items.map(item => h('section', {key: item.id}, [
      heading(item, {
        scrollMarginTop: '16px', transition: 'background-color 600ms',
        backgroundColor: flashId.value === item.id ? 'var(--color-overlay-hover, rgba(128,128,128,0.2))' : 'transparent',
      }),
      h('div', {style: {height: '320px'}}),
    ]))), [aside([
      h(Badge, {label: status.value}),
      h(Outline, {
        items,
        onNavigateStart: (id: string) => {flashId.value = null; status.value = `scrolling to ${id}`;},
        onNavigateEnd: (id: string) => {flashId.value = id; status.value = `arrived at ${id}`;},
      }),
    ])]);
  }),
  story('KeyboardNavigation', () => () => h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: '16px', width: '240px',
  }}, [
    h('button', {type: 'button'}, 'Focus me, then press Tab'),
    h(Outline, {items, onClick: keepDemoOpen}),
    h('button', {type: 'button'}, 'After the outline'),
  ])),
];

export default stories;
