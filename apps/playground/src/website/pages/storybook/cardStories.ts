// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNodeChild} from 'vue';
import {Grid} from '@syntrofic/core';
import {Button} from '@syntrofic/core/Button';
import {Card, type CardProps, type CardVariant} from '@syntrofic/core/Card';
import {HStack, Layout, LayoutContent, LayoutFooter, LayoutHeader, VStack} from '@syntrofic/core/Layout';
import {Section, type SectionProps} from '@syntrofic/core/Section';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Heading, Text} from '@syntrofic/core/Text';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {elevations, noop, story, variants, type RecordAction} from './cardStoryHelpers';

const pageStyle = {backgroundColor: 'var(--color-background-body)', padding: 'var(--spacing-6)'};
const textStyle = {fontFamily: 'var(--font-family-body)', color: 'var(--color-text-primary)', margin: 0};
const headingStyle = {
  fontFamily: 'var(--font-family-body)', color: 'var(--color-text-secondary)', fontSize: '14px',
  margin: '0 0 var(--spacing-2)',
};

function page(child: VNodeChild) {
  return h('div', {style: pageStyle}, [child]);
}

function wrap(children: VNodeChild[]) {
  return h('div', {style: {display: 'flex', gap: 'var(--spacing-6)', flexWrap: 'wrap'}}, children);
}

function paragraph(content: VNodeChild, mode?: 'secondary' | 'inherit') {
  const style = mode === 'secondary' ? {...textStyle, color: 'var(--color-text-secondary)', fontSize: '14px'}
    : mode === 'inherit' ? {...textStyle, color: 'inherit'} : textStyle;
  return h('p', {style}, [content]);
}

function caption(label: string, tag = 'h4') {
  return h(tag, {style: headingStyle}, label);
}

function title(label: string) {
  return h(Heading, {level: 3}, {default: () => label});
}

function vertical(children: VNodeChild[], gap: 1 | 2 | 3 = 2) {
  return h(VStack, {gap}, {default: () => children});
}

function card(props: CardProps, content?: VNodeChild) {
  return h(Card, props, content === undefined ? undefined : {default: () => content});
}

function section(props: SectionProps, content: VNodeChild) {
  return h(Section, props, {default: () => content});
}

function textCard(width: number, label: string, text: VNodeChild, props: CardProps = {}) {
  return card({width, ...props}, vertical([title(label), paragraph(text, 'secondary')]));
}

function labelled(label: string, child: VNodeChild) {
  return h('div', {key: label}, [caption(label), child]);
}

function layoutCard(width: number, label: string, text: string, record?: RecordAction, height?: number) {
  return card({width, height}, h(Layout, {
    header: h(LayoutHeader, {hasDivider: true}, {default: () => title(label)}),
    content: h(LayoutContent, {}, {default: () => paragraph(text, 'secondary')}),
    footer: record ? h(LayoutFooter, {hasDivider: true}, {default: () =>
      h(HStack, {gap: 2, hAlign: 'end'}, {default: () => [
        h(Button, {label: 'Cancel', variant: 'secondary', onClick: () => record('Cancel')}),
        h(Button, {label: 'Save', variant: 'primary', onClick: () => record('Save')}),
      ]}),
    }) : undefined,
  }));
}

// The theme registers this additional variant for the story.
const brand = 'brand' as CardVariant;
const brandTheme = defineTheme({
  name: 'card-brand-variant-demo',
  components: {card: {'variant:brand': {
    backgroundColor: 'var(--color-accent)',
    color: 'var(--color-on-accent)',
    '--selectable-card-ring-color': 'var(--color-on-accent)',
  }}},
});

const payouts = [
  {label: 'Payout', amount: '$1,240.00', id: 'po_1Q8ZK4X7M2N5P3R6T9V1W4YB'},
  {label: 'Refund', amount: '-$86.50', id: 're_3NfK9Lm2Qx7Vb4Tz8Rw1Hy6C'},
  {label: 'Adjustment', amount: '$12.00', id: 'adj_7Hq2Wm9Kx4Lz8Vn3Rb6Tf1PD'},
];

function payoutRows(grid: boolean) {
  const children = payouts.map(({label, amount, id}) => card({}, vertical([
    title(label),
    h(Text, {hasTabularNumbers: true}, {default: () => amount}),
    h(Text, {type: 'supporting', maxLines: grid ? 1 : undefined}, {default: () => id}),
  ], 1)));
  return grid
    ? h(Grid, {columns: 3, gap: 3}, {default: () => children})
    : h(HStack, {gap: 3}, {default: () => children});
}

function frame(label: string, grid: boolean, width?: 320 | 390) {
  return h('div', [
    caption(label, 'p'),
    h('div', {style: {width: width && width + 'px', border: '1px dashed var(--color-border)', borderRadius: '8px'}}, [
      payoutRows(grid),
    ]),
  ]);
}

function example(name: string, render: (record: RecordAction) => VNodeChild): Fixture {
  return story(name, record => () => page(render(record)));
}

const fixtures: readonly Fixture[] = [
  story('Default', (_record, attrs) => () => page(card({width: 300, ...attrs},
    paragraph('Simple content inside a card. The card provides default padding via the --container-padding CSS variable.'),
  )), {
    props: {width: 300, height: undefined, maxWidth: undefined, minHeight: undefined, elevation: 'none'},
    argOptions: {elevation: elevations}, fullscreenArgs: ['width', 'height', 'maxWidth', 'minHeight'],
  }),
  example('WithSimpleContent', () => textCard(320, 'Card Title',
    'This card contains simple content without Layout. The container padding is applied automatically.',
  )),
  example('Elevations', () => wrap(elevations.map(elevation => vertical([
    caption('elevation="' + elevation + '"', 'p'),
    card({width: 220, elevation}, vertical([title(elevation), paragraph('Resting at the ' + elevation + ' shadow level.', 'secondary')], 1)),
  ])))),
  example('WithInnerLayout', record => layoutCard(350, 'Card with Layout',
    'When using Layout, the layout uses negative margin to escape the container padding, then manages its own padding.', record,
  )),
  example('Sizes', () => wrap(([
    ['Small', 200], ['Medium', 300], ['Large', 400],
  ] as const).map(([label, width]) => labelled(label + ' (' + width + 'px)', card({width}, paragraph(label + ' card')))))),
  example('FixedHeight', () => layoutCard(300, 'Fixed Height Card',
    'This card has a fixed height. Content area will scroll if needed.', undefined, 200,
  )),
  example('NestedCards', () => card({width: 400}, vertical([
    title('Parent Card'),
    card({width: '100%'}, paragraph('Nested card resets --container-padding and gets its own padding.', 'secondary')),
    card({width: '100%'}, paragraph('Another nested card with independent padding.', 'secondary')),
  ], 3))),
  example('NestedSections', () => card({width: 400}, [
    section({variant: 'transparent', dividers: ['bottom']}, vertical([
      title('First Section'), paragraph("This section escapes the card padding on top and sides because it's the first child.", 'secondary'),
    ])),
    section({variant: 'transparent', dividers: ['bottom']}, vertical([
      title('Middle Section'), paragraph('Middle sections only escape horizontal padding, maintaining visual separation from adjacent sections.', 'secondary'),
    ])),
    section({variant: 'transparent'}, vertical([
      title('Last Section'), paragraph("This section escapes the card padding on bottom and sides because it's the last child.", 'secondary'),
    ])),
  ])),
  example('SingleSection', () => card({width: 350}, section({variant: 'muted'}, vertical([
    title('Only Section (Full Bleed All Sides)'),
    paragraph('When a section is both first and last child, it gets full bleed on all four sides, completely filling the card.', 'secondary'),
  ])))),
  example('MixedContent', () => wrap([
    labelled('Simple Content', textCard(250, 'Card Title', "Regular content uses the card's container padding.")),
    labelled('With Section', card({width: 250}, section({variant: 'muted'}, vertical([
      title('Card Title'), paragraph('Section content bleeds to the card edges.', 'secondary'),
    ])))),
  ])),
  example('FullBleed', () => wrap([
    labelled('Default (with padding)', card({width: 250}, h('div', {
      style: {backgroundColor: 'rgba(0,100,200,0.2)', padding: '8px'},
    }, [paragraph('Content with card padding')]))),
    labelled('Full Bleed (no padding)', card({width: 250, padding: 0}, h('div', {
      style: {backgroundColor: 'rgba(0,100,200,0.2)', padding: '8px'},
    }, [paragraph('Content touches card edges')]))),
  ])),
  story('OnBackgrounds', () => () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: 0}}, [
    page([
      caption('Cards on wash background'),
      wrap([
        textCard(250, 'Card on Wash', 'Cards stand out clearly against the wash background, creating a layered visual hierarchy.'),
        textCard(250, 'Another Card', 'Multiple cards on wash create a dashboard-like layout.'),
      ]),
    ]),
    section({variant: 'section', width: '100%'}, [
      caption('Cards on surface section'),
      wrap([
        textCard(250, 'Card on Surface', 'On a surface background, cards are more subtle since both share the same base color.'),
        textCard(250, 'Another Card', 'The card border provides separation from the surface.'),
      ]),
    ]),
  ])),
  example('Callout', () => wrap([
    textCard(350, '💡 Tip', [
      'Use ', h('code', 'variant="muted"'),
      ' for callouts, tips, or highlighted information. The muted background provides visual contrast without needing a nested section.',
    ], {variant: 'muted'}),
    textCard(350, '⚠️ Warning', 'Muted cards work well for alerts and warnings too.', {variant: 'muted'}),
  ])),
  example('ColorVariants', () => wrap(variants.map(variant =>
    labelled(variant, card({width: 160, variant}, paragraph(variant))),
  ))),
  example('ThemeAddedVariant', () => h(Theme, {theme: brandTheme, mode: 'light'}, {default: () => wrap([
    labelled('brand (added by the theme)', card({width: 200, variant: brand}, paragraph('brand', 'inherit'))),
    labelled('default (built in)', card({width: 200}, paragraph('default'))),
    ...[true, false].map(isSelected => {
      const state = isSelected ? 'selected' : 'unselected';
      return labelled('brand, ' + state, h(SelectableCard, {
        label: 'brand, ' + state, isSelected, onChange: noop, variant: brand, width: 200,
      }, {default: () => paragraph(state, 'inherit')}));
    }),
  ])})),
  example('Empty', () => wrap([
    labelled('No children', card({width: 250})),
    labelled('No children, minHeight 120', card({width: 250, minHeight: 120})),
  ])),
  example('LongContent', () => wrap([card({width: 280}, vertical([
    title('A card title long enough to wrap onto several lines'),
    paragraph('Cards grow to fit their content, so a long description keeps wrapping rather than being cut off. Sibling cards in a grid stay aligned on their top edge and the tallest one sets the row height.'),
  ]))])),
  example('NarrowContainer', () => h('div', {style: {width: '320px'}}, [
    card({}, vertical([title('Narrow container'), paragraph('The card fills the container it is given.')])),
  ])),
  example('InNarrowRow', () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'}}, [
    frame('HStack, 390px frame, raw IDs (clipped at the card edge)', false, 390),
    frame('HStack, 320px frame, raw IDs', false, 320),
    frame('Grid columns={3}, 390px frame, IDs truncated with maxLines={1}', true, 390),
    frame('Grid columns={3}, 320px frame, IDs truncated', true, 320),
    frame('Grid columns={3}, full width (unchanged)', true),
  ])),
];

export default fixtures;
