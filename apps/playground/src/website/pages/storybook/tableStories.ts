// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {HStack, Layout, LayoutContent, LayoutFooter, LayoutHeader, VStack} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {Heading, Text} from '@syntrofic/core/Text';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, pixel, proportional,
  type TableColumn,
} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {sort, story, table} from './tableSatelliteStoryHelpers';

interface User extends Record<string, unknown> {
  id: string;
  name: string;
  email: string;
  role: string;
  age: number;
}

const users: User[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    role: 'Engineer',
    age: 30,
  },
  {
    id: '2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    role: 'Designer',
    age: 25,
  },
  {
    id: '3',
    name: 'Charlie Brown',
    email: 'charlie@example.com',
    role: 'PM',
    age: 35,
  },
  {
    id: '4',
    name: 'Diana Prince',
    email: 'diana@example.com',
    role: 'Engineer',
    age: 28,
  },
  {
    id: '5',
    name: 'Eve Davis',
    email: 'eve@example.com',
    role: 'Designer',
    age: 32,
  },
];

const columns: TableColumn<User>[] = [
  {key: 'name', header: 'Name', width: proportional(1)},
  {key: 'email', header: 'Email', width: proportional(2)},
  {key: 'role', header: 'Role', width: proportional(1)},
  {key: 'age', header: 'Age', width: pixel(80)},
];

interface OverflowRow extends Record<string, unknown> {
  scenario: string;
  content: string;
}

const overflowData: OverflowRow[] = [
  {
    scenario: 'Long unbroken string',
    content:
      'a_very_long_string_like_this_that_overflows_the_column_without_any_spaces_or_hyphens',
  },
  {
    scenario: 'Normal prose',
    content:
      'This is a longer sentence that might wrap or truncate depending on the textOverflow setting of the table.',
  },
  {
    scenario: 'Short text',
    content: 'Fits fine.',
  },
];

const simpleColumns: TableColumn<User>[] = [
  {key: 'name', header: 'Name', width: proportional(1)},
  {key: 'role', header: 'Role', width: proportional(1)},
  {key: 'email', header: 'Email', width: proportional(2)},
];

interface Transaction extends Record<string, unknown> {
  id: string;
  description: string;
  category: string;
  quantity: number;
  amount: string;
}

const transactions: Transaction[] = [
  {
    id: '1',
    description: 'Cloud hosting (monthly)',
    category: 'Infrastructure',
    quantity: 1,
    amount: '$2,400.00',
  },
  {
    id: '2',
    description: 'Design software licenses',
    category: 'Tools',
    quantity: 12,
    amount: '$1,188.00',
  },
  {
    id: '3',
    description: 'Team offsite catering',
    category: 'Events',
    quantity: 45,
    amount: '$3,150.00',
  },
  {
    id: '4',
    description: 'Ergonomic keyboards',
    category: 'Hardware',
    quantity: 8,
    amount: '$1,592.00',
  },
  {
    id: '5',
    description: 'Annual conference tickets',
    category: 'Travel',
    quantity: 3,
    amount: '$4,500.00',
  },
];

const alignedColumns: TableColumn<Transaction>[] = [
  {key: 'description', header: 'Description', width: proportional(2)},
  {key: 'category', header: 'Category'},
  {key: 'quantity', header: 'Qty', align: 'center', width: pixel(80)},
  {key: 'amount', header: 'Amount', align: 'end', width: pixel(120)},
];

interface TeamMember extends Record<string, unknown> {
  id: string;
  name: string;
  bio: string;
  role: string;
}

const teamMembers: TeamMember[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    bio: 'Full-stack engineer with 8 years of experience. Specializes in distributed systems and performance optimization. Previously at Stripe and Google.',
    role: 'Staff Engineer',
  },
  {
    id: '2',
    name: 'Bob Smith',
    bio: 'Product designer focused on design systems and accessibility.',
    role: 'Senior Designer',
  },
  {
    id: '3',
    name: 'Charlie Brown',
    bio: 'Engineering manager leading the platform team. Passionate about developer experience, tooling, and building inclusive teams that ship with confidence.',
    role: 'EM',
  },
];

interface Employee extends Record<string, unknown> {
  id: string;
  name: string;
  department: string;
  title: string;
  location: string;
  email: string;
  status: string;
}

const mobileData: Employee[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    department: 'Engineering',
    title: 'Senior Software Engineer',
    location: 'San Francisco',
    email: 'alice.johnson@example.com',
    status: 'Active',
  },
  {
    id: '2',
    name: 'Bob Martinez',
    department: 'Product Design',
    title: 'Lead Product Designer',
    location: 'New York',
    email: 'bob.martinez@example.com',
    status: 'Active',
  },
  {
    id: '3',
    name: 'Carol Williams',
    department: 'Data Science',
    title: 'Staff Data Scientist',
    location: 'Seattle',
    email: 'carol.williams@example.com',
    status: 'On Leave',
  },
];

const mobileColumns: TableColumn<Employee>[] = [
  {key: 'name', header: 'Name'},
  {key: 'department', header: 'Department'},
  {key: 'title', header: 'Title'},
  {key: 'location', header: 'Location'},
  {key: 'email', header: 'Email'},
  {key: 'status', header: 'Status'},
];

interface AppComparison extends Record<string, unknown> {
  id: string;
  criterion: string;
  obsidian: string;
  notion: string;
  apple: string;
}

const appComparison: AppComparison[] = [
  {
    id: 'best',
    criterion: 'Best at',
    obsidian: 'Linked notes',
    notion: 'Team docs',
    apple: 'Quick capture',
  },
  {
    id: 'data',
    criterion: 'Your data',
    obsidian: 'Local files',
    notion: 'Their cloud',
    apple: 'iCloud',
  },
  {
    id: 'offline',
    criterion: 'Offline',
    obsidian: 'Full',
    notion: 'Partial',
    apple: 'Full',
  },
];

const appComparisonColumns: TableColumn<AppComparison>[] = [
  {key: 'criterion', header: 'Criterion'},
  {key: 'obsidian', header: 'Obsidian'},
  {key: 'notion', header: 'Notion'},
  {key: 'apple', header: 'Apple Notes'},
];

interface PropEntry extends Record<string, unknown> {
  name: string;
  type: string;
  description: string;
}

const propData: PropEntry[] = [
  {
    name: 'label',
    type: 'string',
    description: 'The visible text label for the button.',
  },
  {
    name: 'variant',
    type: "'primary' | 'secondary' | 'ghost' | 'danger'",
    description:
      'Visual style variant. Primary for main actions, secondary for supporting actions, ghost for minimal emphasis, danger for destructive operations.',
  },
  {
    name: 'size',
    type: "'sm' | 'md' | 'lg'",
    description: 'Controls button height, padding, and font size.',
  },
  {
    name: 'isDisabled',
    type: 'boolean',
    description:
      'Disables the button, preventing interactions and applying disabled styling.',
  },
  {
    name: 'onClick',
    type: '(event: MouseEvent) => void',
    description: 'Callback fired when the button is clicked.',
  },
  {
    name: 'startIcon',
    type: 'ReactNode',
    description: 'Icon rendered before the label text.',
  },
];

const argOptions = {
  density: ['compact', 'balanced', 'spacious'],
  dividers: ['rows', 'columns', 'grid', 'none'],
  verticalAlign: ['middle', 'top', 'bottom'],
};
function userArgs(name: string, props: Record<string, unknown> = {}) {
  const args = {density: 'balanced', dividers: 'rows', verticalAlign: 'middle', hasHover: false, isStriped: false, ...props};
  return story(name, attrs => () => table(users, columns, {}, {...args, ...attrs}), {
    argOptions, props: args, fullscreenArgs: ['hasHover', 'isStriped'],
  });
}
function fixed(name: string, render: () => VNode, play?: Fixture['play']) {
  return story(name, () => render, {play});
}
function stack(children: VNodeChild[], width?: string) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '32px', width}}, children);
}
function caption(label: string, content: VNode, tag: 'h4' | 'p' = 'p') {
  return h('div', [h(tag, {style: {margin: '0 0 8px', fontWeight: 600}}, label), content]);
}
function narrow(width: number, content: VNode) {
  return h('div', {style: {width: width + 'px', border: '1px dashed #ccc', borderRadius: '8px'}}, [content]);
}
function childrenMode(headings: string[], rows: string[][], props: Record<string, unknown>) {
  return h(Table, props, {default: () => [
    h(TableHeader, {}, {default: () => h(TableRow, {}, {
      default: () => headings.map(label => h(TableHeaderCell, {}, {default: () => label})),
    })}),
    h(TableBody, {}, {default: () => rows.map((row, index) => h(TableRow, {key: index}, {
      default: () => row.map(value => h(TableCell, {}, {default: () => value})),
    }))}),
  ]});
}
const customCells: TableColumn<User>[] = [
  {key: 'name', header: 'Name'},
  {key: 'email', header: 'Email', width: proportional(2), renderCell: item =>
    h('a', {href: 'mailto:' + item.email, style: {color: 'inherit'}}, item.email)},
  {key: 'role', header: 'Role', renderCell: item => {
    const color = item.role === 'Engineer' ? 'blue' : 'purple';
    return h('span', {style: {
      padding: 'var(--spacing-0-5) var(--spacing-2)', borderRadius: 'var(--radius-inner)',
      fontSize: 'var(--font-size-xs)', backgroundColor: 'var(--color-background-' + color + ')',
      color: 'var(--color-text-' + color + ')',
    }}, item.role);
  }},
  {key: 'age', header: 'Age', width: pixel(80)},
];
const verticalAlignColumns: TableColumn<TeamMember>[] = [
  {key: 'name', header: 'Name', width: pixel(140)},
  {key: 'bio', header: 'Bio', width: proportional(3), renderCell: item =>
    h('span', {style: {whiteSpace: 'normal', overflow: 'visible', display: 'block'}}, item.bio)},
  {key: 'role', header: 'Role', align: 'end', width: pixel(140)},
];
const overflowColumns: TableColumn<OverflowRow>[] = [
  {key: 'scenario', header: 'Scenario', width: pixel(160)}, {key: 'content', header: 'Content', width: proportional(1)},
];
const propColumns: TableColumn<PropEntry>[] = [
  {key: 'name', header: 'Prop', width: pixel(140), renderCell: item =>
    h(Text, {type: 'code', weight: 'bold'}, {default: () => item.name})},
  {key: 'type', header: 'Type', width: pixel(240), renderCell: item =>
    h(Text, {type: 'code', color: 'secondary'}, {default: () => item.type})},
  {key: 'description', header: 'Description'},
];
const densities = ['compact', 'balanced', 'spacious'] as const;
function containerPage(content: VNode) {
  return h('div', {style: {backgroundColor: 'var(--color-background-body)', padding: 'var(--spacing-6)'}}, [content]);
}
function cards(children: VNode[]) {
  return h('div', {style: {display: 'flex', gap: 'var(--spacing-6)', flexWrap: 'wrap', alignItems: 'start'}}, children);
}
function card(content: () => VNodeChild, width?: number, padding?: 0) {
  return h(Card, {width, padding}, {default: content});
}
function heading(label: string, level: 3 | 4 = 3) {
  return h(Heading, {level}, {default: () => label});
}
function simple(count: number, props: Record<string, unknown> = {}) {
  return table(users.slice(0, count), simpleColumns, {}, props);
}
function mobile() {
  return table(mobileData, mobileColumns, {}, {density: 'compact', dividers: 'rows', textOverflow: 'truncate'});
}
function propsTable() {
  return table(propData, propColumns, {}, {idKey: 'name', density: 'spacious', dividers: 'rows'});
}
function button(label: string, variant: 'primary' | 'secondary') {
  return h(Button, {label, variant}, {default: () => label});
}

async function painted(canvas: HTMLElement, signal: AbortSignal) {
  await canvas.ownerDocument.fonts?.ready;
  const view = canvas.ownerDocument.defaultView;
  if (!view || signal.aborted) return;
  await new Promise<void>(resolve => view.requestAnimationFrame(() => view.requestAnimationFrame(() => resolve())));
}
async function waitForInlineScroll(wrapper: HTMLElement, signal: AbortSignal, expected: boolean) {
  const view = wrapper.ownerDocument.defaultView;
  if (!view) return;
  const start = view.performance.now();
  const hasExpectedState = () => expected
    ? wrapper.getAttribute('data-scrollable-inline') === 'true'
    : !wrapper.hasAttribute('data-scrollable-inline');
  while (!hasExpectedState() && !signal.aborted && view.performance.now() - start < 1000) {
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
}
function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const fixtures: readonly Fixture[] = [
  userArgs('Default'), userArgs('Compact', {density: 'compact'}), userArgs('Spacious', {density: 'spacious'}),
  userArgs('StripedWithHover', {isStriped: true, hasHover: true}), userArgs('GridDividers', {dividers: 'grid'}),
  userArgs('ColumnDividers', {dividers: 'columns'}), userArgs('NoDividers', {dividers: 'none'}),
  fixed('AutoColumns', () => h(Table, {data: [
    {name: 'Alice', role: 'Engineer', status: 'Active'}, {name: 'Bob', role: 'Designer', status: 'Away'},
  ], hasHover: true})),
  fixed('CustomCellRenderer', () => table(users, customCells, {}, {hasHover: true})),
  fixed('ChildrenMode', () => childrenMode(['Name', 'Email', 'Role'], users.slice(0, 4).map(user =>
    [user.name.split(' ')[0]!, user.email, user.role]), {density: 'balanced', dividers: 'rows', isStriped: true, hasHover: true})),
  fixed('ChildrenModeNarrow', () => narrow(320, childrenMode(
    ['Priority', 'Workflow', 'Median wait', 'Slowest wait', 'Jobs', 'Status'], [
      ['Background', 'Continuous', '12 min', '95 min', '48,210', 'Watching'],
      ['Interactive', 'Landing', '2 min', '19 min', '9,804', 'Healthy'],
    ], {density: 'compact', dividers: 'rows'},
  )), async (canvas, signal) => {
    await painted(canvas, signal);
    if (signal.aborted) return;
    const wrappers = canvas.querySelectorAll<HTMLElement>('.astryx-table-scroll-wrapper');
    invariant(wrappers.length === 1, 'Expected one table scroll wrapper');
    const wrapper = wrappers[0]!;
    await waitForInlineScroll(wrapper, signal, true);
    if (signal.aborted) return;
    invariant(wrapper.dataset.scrollableInline === 'true' && wrapper.scrollWidth > wrapper.clientWidth, 'Expected horizontal scroll');
    for (const header of canvas.querySelectorAll('th')) {
      invariant(header.scrollWidth <= header.clientWidth + 1, 'Expected each heading to fit');
    }
    for (const cell of canvas.querySelectorAll('td')) {
      const range = canvas.ownerDocument.createRange();
      range.selectNodeContents(cell);
      const lines = new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top)));
      invariant(lines.size <= (cell.textContent ?? '').trim().split(/\s+/).length, 'Expected cells to wrap between words');
    }
  }),
  fixed('AllDensities', () => stack(densities.map((density, index) => caption(
    ['Compact', 'Balanced (default)', 'Spacious'][index]!, table(users.slice(0, 3), columns, {}, {density}),
  )))),
  userArgs('KitchenSink', {density: 'compact', dividers: 'grid', isStriped: true, hasHover: true}),
  fixed('OverflowBehavior', () => stack([
    caption('Wrap (default)', table(overflowData, overflowColumns, {}, {idKey: 'scenario', dividers: 'grid'}), 'h4'),
    caption('Truncate (with tooltip on hover)', table(overflowData, overflowColumns, {}, {
      idKey: 'scenario', dividers: 'grid', textOverflow: 'truncate',
    }), 'h4'),
  ], '480px')),
  fixed('InCard', () => containerPage(cards([
    caption('Table in Card (auto bleed)', card(() => simple(4), 480), 'h4'),
    caption('Before: Card padding={0} (old pattern)', card(() => simple(4), 480, 0), 'h4'),
  ]))),
  fixed('InCardWithHeading', () => containerPage(card(() => h(VStack, {gap: 3}, {
    default: () => [heading('Team Members'), simple(4, {hasHover: true})],
  }), 520))),
  fixed('InCardWithLayout', () => containerPage(card(() => h(Layout, {}, {
    header: () => h(LayoutHeader, {hasDivider: true}, {default: () => heading('User Directory')}),
    default: () => h(LayoutContent, {}, {default: () => simple(users.length, {hasHover: true, isStriped: true})}),
    footer: () => h(LayoutFooter, {hasDivider: true}, {default: () =>
      h(HStack, {gap: 2, hAlign: 'end'}, {default: () => [button('Export', 'secondary'), button('Add User', 'primary')]}),
    }),
  }), 560))),
  fixed('InCardWithSection', () => containerPage(card(() => [
    h(VStack, {gap: 3}, {default: () => [
      heading('Dashboard'),
      h('p', {style: {fontFamily: 'var(--font-family-body)', color: 'var(--color-text-secondary)', fontSize: '14px', margin: 0}},
        'The table below is in a wash section for visual separation.'),
    ]}),
    h(Section, {variant: 'muted'}, {default: () => simple(3, {density: 'compact'})}),
  ], 520))),
  fixed('InCardDensities', () => containerPage(cards(densities.map(density => caption(density,
    card(() => h(VStack, {gap: 2}, {default: () => [heading('Team', 4), simple(3, {density})]}), 400), 'h4',
  ))))),
  fixed('StandaloneVsContainer', () => containerPage(cards([
    caption('Standalone (no container)', h('div', {style: {width: '400px'}}, [simple(3)]), 'h4'),
    caption('Inside Card', card(() => simple(3), 400), 'h4'),
  ]))),
  fixed('ColumnAlignment', () => table(transactions, alignedColumns, {}, {hasHover: true, dividers: 'rows'})),
  fixed('VerticalAlignment', () => stack((['middle', 'top', 'bottom'] as const).map(verticalAlign =>
    caption('verticalAlign="' + verticalAlign + '"', table(teamMembers, verticalAlignColumns, {}, {verticalAlign, dividers: 'rows'})),
  ))),
  fixed('ResponsiveScroll', () => stack([
    caption('320px container — 6 columns, horizontal scroll', narrow(320, mobile())),
    caption('480px container — same table, no unnecessary scroll', narrow(480, mobile())),
    caption('Full width — no scroll needed', mobile()),
  ]), async (canvas, signal) => {
    await painted(canvas, signal);
    if (signal.aborted) return;
    const wrappers = canvas.querySelectorAll<HTMLElement>('.astryx-table-scroll-wrapper');
    invariant(wrappers.length === 3, 'Expected three table scroll wrappers');
    const [narrow, medium, wide] = Array.from(wrappers);
    await waitForInlineScroll(narrow!, signal, true);
    if (signal.aborted) return;
    invariant(narrow!.dataset.scrollableInline === 'true' && narrow!.scrollWidth > narrow!.clientWidth, 'Expected the narrow table to scroll');
    invariant(narrow!.querySelector('table')?.style.minWidth === '360px', 'Expected the compact six-column minimum width');
    for (const header of narrow!.querySelectorAll('th')) {
      invariant(header.getBoundingClientRect().width >= 59, 'Expected at least 59px per header');
    }
    for (const fitting of [medium!, wide!]) {
      await waitForInlineScroll(fitting, signal, false);
      if (signal.aborted) return;
      invariant(!fitting.hasAttribute('data-scrollable-inline') && fitting.scrollWidth <= fitting.clientWidth + 1, 'Expected the wider tables to fit');
    }
  }),
  fixed('ResponsiveScrollInCard', () => narrow(360, card(mobile))),
  story('HeadingOverflow', () => {
    const sorting = sort(() => appComparison);
    const sortableColumns = appComparisonColumns.map(column => ({...column, sortable: column.key !== 'criterion'}));
    const props = {density: 'compact', dividers: 'grid'};
    return () => stack([
      h('div', {'data-heading-overflow': 'wrap'}, [table(appComparison, appComparisonColumns, {}, props)]),
      h('div', {'data-heading-overflow': 'sortable'}, [table(appComparison, sortableColumns, {sort: sorting.plugin}, props)]),
      h('div', {'data-heading-overflow': 'truncate'}, [table(appComparison, appComparisonColumns, {}, {...props, textOverflow: 'truncate'})]),
    ]);
  }),
  fixed('PropsTablePattern', () => stack([
    caption('360px — docsite props table on mobile', narrow(360, propsTable())),
    caption('Full width — normal desktop experience', propsTable()),
  ])),
];

export default fixtures;
