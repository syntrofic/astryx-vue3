// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type CSSProperties, type VNode, type VNodeChild} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Grid, GridSpan, type GridProps, type GridSpanProps} from '@syntrofic/core/Grid';
import {VStack} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {Text, type TextProps} from '@syntrofic/core/Text';
import {Tokenizer} from '@syntrofic/core/Tokenizer';
import type {SearchableItem} from '@syntrofic/core/Typeahead';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const spacings = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10];
const inheritGap = 'Same as gap';
const gapOverrides = [inheritGap, ...spacings];
const alignment = ['start', 'center', 'end', 'stretch'];
const sectionLabel = {marginBlockEnd: 'var(--spacing-2)'};
const sectionStyle = {padding: 'var(--spacing-4)', backgroundColor: 'var(--color-background-surface)'};
const itemStyle = {
  padding: 'var(--spacing-4)', textAlign: 'center',
  backgroundColor: 'var(--color-background-body)', borderRadius: 'var(--radius-element)',
} as const;
const featuredStyle = {
  ...itemStyle, padding: 'var(--spacing-6)', backgroundColor: 'var(--color-accent-muted)',
  height: '100%', boxSizing: 'border-box',
} as const;
const cardImageStyle = {
  height: '120px', backgroundColor: 'var(--color-background-body)',
  borderRadius: 'var(--radius-element)', marginBlockEnd: 'var(--spacing-3)',
};
const stackStyle = {display: 'flex', flexDirection: 'column', gap: 'var(--spacing-6)'} as const;

function text(label: string, props: TextProps = {type: 'body'}) {
  return h(Text, props, {default: () => label});
}
function supporting(label: string) {
  return text(label, {type: 'supporting', xstyle: sectionLabel});
}
function grid(props: GridProps & {'data-testid'?: string}, children: VNode[]) {
  return h(Grid, props, {default: () => children});
}
function span(props: GridSpanProps & {'data-testid'?: string}, child: VNode) {
  return h(GridSpan, props, {default: () => child});
}
function item(label: string, featured = false, key?: number) {
  return h('div', {key, style: featured ? featuredStyle : itemStyle}, [text(label)]);
}
function items(count: number) {
  return Array.from({length: count}, (_, index) => item('Item ' + (index + 1), false, index));
}
function panel(children: VNode[], label?: string) {
  return h('div', {style: sectionStyle}, label ? [supporting(label), ...children] : children);
}
function gridPanel(columns: GridProps['columns'], count: number, label: string, props: GridProps = {gap: 4}) {
  return panel([grid({columns, ...props}, items(count))], label);
}
function card(title: string, description: string, image = false, key?: number) {
  return h(Card, {key}, {default: () => [
    image ? h('div', {style: cardImageStyle}) : null,
    text(title, {type: 'label', display: 'block'}), text(description, {type: 'supporting', display: 'block'}),
  ]});
}
function section(label: string, children: VNodeChild) {
  return h(Section, {variant: 'muted'}, {default: () => [supporting(label), children]});
}
function fixture(name: string, render: () => VNode, options?: Partial<Fixture>) {
  return story(name, () => render, options);
}

const longTokens: SearchableItem[] = [
  {id: 'short', label: 'Design'},
  {id: 'long', label: 'A long token label with spaces that is much wider than the 500px grid cell it sits in, so it has to truncate'},
];
const longTokenSource = {
  search: () => longTokens,
  bootstrap: () => longTokens,
};

function requireGeometry(condition: unknown, error: string): asserts condition {
  if (!condition) throw new Error(error);
}

const gridSpanWithLongContent = fixture('GridSpanWithLongContent', () => panel([
  h('div', {'data-testid': 'host', style: {
    maxWidth: '500px', minWidth: 0, outline: '1px dashed var(--color-border-emphasized)',
  }}, [grid({columns: {minWidth: 280, max: 2}, gap: 4}, [
    span({columns: 'full'}, h(VStack, {}, {default: () => h(Tokenizer, {
      label: 'Labels', width: '100%', searchSource: longTokenSource, value: longTokens, onChange: () => {},
    })})),
  ])]),
], 'The dashed box is 500px wide. The long token truncates inside it.'), {
  title: 'GridSpan contains a long token (#7438)',
  play(canvas, signal) {
    if (signal.aborted) return;
    const host = canvas.querySelector('[data-testid="host"]');
    const childSpan = host?.querySelector('.astryx-grid-span');
    const field = childSpan?.firstElementChild;
    requireGeometry(host && childSpan && field, 'Expected the host, its GridSpan and the field stack');
    const edge = host.getBoundingClientRect().right + 0.5;
    requireGeometry(childSpan.getBoundingClientRect().right <= edge, 'The span exceeds the host width');
    requireGeometry(field.getBoundingClientRect().right <= edge, 'The token field exceeds the host width');
  },
});

const auditMatrix = fixture('AuditMatrix', () => h('div', {
  'data-testid': 'grid-audit-host', style: {...stackStyle, boxSizing: 'border-box', inlineSize: '100%', maxInlineSize: '720px', minInlineSize: 0},
}, [
  grid({'data-testid': 'grid-audit-fixed', columns: 3, gap: 2}, ['One', 'Two', 'Three'].map(label => item(label))),
  grid({'data-testid': 'grid-audit-responsive', columns: {minWidth: 180, max: 3}, gap: 2}, ['One', 'Two', 'Three'].map(label => item(label))),
  grid({'data-testid': 'grid-audit-fill', columns: {minWidth: 160}, gap: 2}, ['Fill one', 'Fill two'].map(label => item(label))),
  grid({'data-testid': 'grid-audit-fit', columns: {minWidth: 160, repeat: 'fit'}, gap: 2}, ['Fit one', 'Fit two'].map(label => item(label))),
  grid({'data-testid': 'grid-audit-span-grid', columns: 3, gap: 2}, [
    span({columns: 'full', 'data-testid': 'grid-audit-span'}, item('All explicit columns')),
    ...['One', 'Two', 'Three'].map(label => item(label)),
  ]),
]), {
  play(canvas, signal) {
    if (signal.aborted) return;
    function byId(id: string) {
      const element = canvas.querySelector<HTMLElement>(`[data-testid="grid-audit-${id}"]`);
      requireGeometry(element, `Expected the ${id} audit element`);
      return element;
    }
    const host = byId('host');
    const fixed = byId('fixed');
    const responsive = byId('responsive');
    const fill = byId('fill');
    const fit = byId('fit');
    const spanGrid = byId('span-grid');
    const childSpan = byId('span');
    const view = canvas.ownerDocument.defaultView;
    requireGeometry(view, 'Expected a document view');
    const fixedStyle = view.getComputedStyle(fixed);
    requireGeometry(fixed.classList.contains('astryx-grid') && childSpan.classList.contains('astryx-grid-span') && fixedStyle.display === 'grid',
      'Expected Grid, span and grid display');
    const positions = Array.from(fixed.children, child => child.getBoundingClientRect().left);
    requireGeometry(positions.length === 3 && positions.slice(1).every((left, i) =>
      fixedStyle.direction === 'rtl' ? positions[i]! > left : positions[i]! < left), 'Expected three fixed columns in reading direction');
    const hostRight = host.getBoundingClientRect().right;
    for (const grid of [fixed, responsive, fill, fit, spanGrid]) {
      requireGeometry(grid.getBoundingClientRect().right <= hostRight + 0.5, 'Expected the grid to fit within the host');
    }
    requireGeometry(host.scrollWidth <= host.clientWidth + 1, 'Expected no inline scrollbar');
    const responsiveStyle = view.getComputedStyle(responsive);
    const tracks = responsiveStyle.gridTemplateColumns.split(' ').filter(Boolean).length;
    const gap = Number.parseFloat(responsiveStyle.columnGap) || 0;
    const expected = Math.min(3, Math.max(1, Math.floor((responsive.clientWidth + gap) / (180 + gap))));
    requireGeometry(tracks === expected, 'Unexpected responsive column count');
    if (expected === 3) {
      const fitWidth = fit.firstElementChild?.getBoundingClientRect().width ?? 0;
      const fillWidth = fill.firstElementChild?.getBoundingClientRect().width ?? 0;
      requireGeometry(fitWidth > fillWidth, 'Expected auto-fit items to expand wider than auto-fill items');
    }
    const expectedEdges = spanGrid.getBoundingClientRect();
    const actualEdges = childSpan.getBoundingClientRect();
    requireGeometry(Math.abs(actualEdges.left - expectedEdges.left) <= 0.5 && Math.abs(actualEdges.right - expectedEdges.right) <= 0.5,
      'Expected a full span to share both inline edges of the grid');
  },
});

const resizeStyle: CSSProperties = {maxWidth: '520px', resize: 'horizontal', overflow: 'auto'};
export default [
  story('Default', attrs => () => {
    const {rowGap, columnGap, ...options} = attrs;
    return panel([grid({
      columns: 3, gap: 4, ...options,
      rowGap: typeof rowGap === 'number' ? rowGap as GridProps['rowGap'] : undefined,
      columnGap: typeof columnGap === 'number' ? columnGap as GridProps['columnGap'] : undefined,
    }, items(6))]);
  }, {
    props: {columns: 3, gap: 4, rowGap: inheritGap, columnGap: inheritGap, align: 'stretch', justify: 'stretch'},
    fullscreenArgs: ['columns'],
    argOptions: {gap: spacings, rowGap: gapOverrides, columnGap: gapOverrides, align: alignment, justify: alignment},
  }),
  fixture('FixedColumns', () => h('div', {style: stackStyle}, [
    gridPanel(2, 4, '2 Columns'), gridPanel(4, 8, '4 Columns'),
  ])),
  fixture('ResponsiveAutoFit', () => h(VStack, {gap: 6}, {default: () => [
    gridPanel({minWidth: 200, repeat: 'fit'}, 2, "columns={{minWidth: 200, repeat: 'fit'}} with 2 items — cards stretch to fill"),
    gridPanel({minWidth: 200, repeat: 'fit'}, 6, 'Same auto-fit grid with 6 items; items fill the available tracks'),
  ]})),
  fixture('ResponsiveAutoFill', () => gridPanel({minWidth: 200}, 3,
    'Resize the viewport — columns auto-fill, empty tracks preserved (min 200px per item)')),
  fixture('FillVsFitComparison', () => h(VStack, {gap: 6}, {default: () => [
    gridPanel({minWidth: 250}, 2, 'auto-fill (default) — items stay consistent width, empty tracks preserved'),
    gridPanel({minWidth: 250, repeat: 'fit'}, 2, 'auto-fit — items stretch to fill all available space'),
  ]})),
  fixture('CappedResponsive', () => gridPanel({minWidth: 250, max: 3}, 6,
    'Responsive with max 3 columns (min 250px per item; column count is capped but present columns always fill)')),
  fixture('CappedCollapsesToFullWidth', () => panel([h('div', {style: resizeStyle}, [
    grid({columns: {minWidth: 360, max: 2}, gap: 4}, [item('Left block'), item('Right block')]),
  ])], 'columns={{minWidth: 360, max: 2}} — resize the viewport narrow enough that only one column fits. The lone column stretches to full width (no dead space on the right); on wider viewports it caps at 2.'),
  {title: 'Capped — fills when collapsed (#3391)'}),
  fixture('WithGridSpan', () => panel([grid({columns: 4, gap: 4}, [
    span({columns: 2}, item('Spans 2 columns', true)), item('Normal'), item('Normal'), item('Normal'),
    span({columns: 3}, item('Spans 3 columns', true)), span({columns: 'full'}, item('Full width (spans all columns)', true)),
  ])], 'Using GridSpan to span multiple columns/rows')),
  gridSpanWithLongContent,
  fixture('GridSpanWithRows', () => panel([grid({columns: 4, gap: 4}, [
    span({columns: 2, rows: 2}, item('2x2 Featured', true)), ...items(6),
  ])], 'Grid items spanning both columns and rows')),
  fixture('GalleryExample', () => section('Gallery/Card Grid — Responsive with min 280px cards (auto-fill)',
    grid({columns: {minWidth: 280}, gap: 5}, Array.from({length: 8}, (_, index) =>
      card('Card Title ' + (index + 1), 'A brief description of the card content goes here.', true, index))))),
  fixture('DifferentGaps', () => h('div', {style: stackStyle}, [
    gridPanel(3, 6, 'Same gap for rows and columns (gap=4)'),
    gridPanel(3, 6, 'Different gaps: rowGap=2, columnGap=6', {rowGap: 2, columnGap: 6}),
  ])),
  fixture('DashboardLayout', () => section('Dashboard-style layout with different sized widgets',
    grid({columns: 4, gap: 4}, [
      span({columns: 2, rows: 2}, card('Main Chart', 'Large visualization widget')),
      ...Array.from({length: 4}, (_, index) => card('Metric ' + (index + 1), 'Quick stat', false, index)),
      span({columns: 'full'}, card('Full-width Section', 'This section spans all explicit columns')),
    ]))),
  auditMatrix,
] satisfies readonly Fixture[];
