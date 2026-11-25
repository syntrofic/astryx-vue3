// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref, type VNode} from 'vue';
import {paginateData, useTablePagination, type TableColumn, type UseTablePaginationConfig} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {frame, note, select, story, table} from './tableSatelliteStoryHelpers';

const roles = ['Engineer', 'Designer', 'Manager', 'Admin', 'Analyst'];
const users = Array.from({length: 50}, (_, i) => ({
  id: String(i + 1), name: 'User ' + (i + 1), email: 'user' + (i + 1) + '@example.com', role: roles[i % 5],
}));
type User = typeof users[number];
const columns: TableColumn<User>[] = [
  {key: 'name', header: 'Name'}, {key: 'email', header: 'Email'}, {key: 'role', header: 'Role'},
];
const variants = ['pages', 'count', 'compact', 'dots', 'none'] as const;
const positions = ['below', 'above', 'both', 'none'] as const;
const aligns = ['start', 'center', 'end'] as const;

type Options = Pick<UseTablePaginationConfig, 'variant' | 'position' | 'align' | 'label'>;
type Scenario = 'server' | 'size' | 'cursor' | 'selection';

function paginated(options: Options = {}, scenario?: Scenario) {
  const page = ref(1);
  const size = ref(10);
  const data = computed(() => paginateData(users, page.value, size.value));
  const cursor = scenario === 'cursor';
  const pagination = useTablePagination<User>({
    get page() { return page.value; },
    onPageChange(next) { page.value = next; },
    get pageSize() { return size.value; },
    totalItems: cursor ? undefined : users.length,
    get hasMore() { return cursor ? page.value * size.value < users.length : undefined; },
    onPageSizeChange: scenario === 'size' ? next => { size.value = next; } : undefined,
    pageSizeOptions: scenario === 'size' ? [5, 10, 25, 50] : undefined,
    get variant() { return options.variant; },
    get position() { return options.position; },
    get align() { return options.align; },
    label: options.label,
  });
  const selection = scenario === 'selection' ? select(() => data.value) : undefined;
  return {
    render: () => table(data.value, columns, selection ? {selection: selection.plugin, pagination} : {pagination}),
    description: () => cursor ? 'Cursor-based: total unknown, only hasMore=' + (page.value * size.value < users.length) + '.'
      : scenario === 'server' ? 'Simulated server-side pagination: only the current page of data is passed to the table.'
      : selection ? 'Pagination + Selection composed. Selected: ' + selection.selected.value.size : undefined,
  };
}

function example(name: string, options?: Options, scenario?: Scenario) {
  return story(name, () => {
    const demo = paginated(options, scenario);
    return () => {
      const description = demo.description();
      return frame([description ? note(description) : null, demo.render()]);
    };
  });
}

const MatrixTable = defineComponent({
  props: {variant: String, position: String, align: String},
  setup(props) {
    return paginated({
      variant: props.variant as Options['variant'],
      position: props.position as Options['position'],
      align: props.align as Options['align'],
      label: 'Table pagination (' + props.variant + ', ' + props.position + ', ' + props.align + ')',
    }).render;
  },
});

function matrixRow(variant: string, position: string, align: string): VNode {
  return h('div', {
    key: variant + '-' + position + '-' + align,
    style: {marginBottom: '48px', paddingBottom: '48px', borderBottom: '1px solid #e5e5e5'},
  }, [
    h('div', {style: {display: 'inline-flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap'}},
      Object.entries({variant, position, align}).map(([label, value]) => h('span', {
        key: label, style: {fontSize: '11px', fontFamily: 'monospace', background: '#f0f0f0', borderRadius: '4px', padding: '2px 6px', color: '#555'},
      }, label + '="' + value + '"')),
    ),
    h(MatrixTable, {variant, position, align}),
  ]);
}

const fixtures: readonly Fixture[] = [
  example('Default'),
  example('ServerSide', {}, 'server'),
  example('PageSizeSelector', {}, 'size'),
  example('CursorBased', {}, 'cursor'),
  example('PositionAbove', {position: 'above'}),
  example('PositionBoth', {position: 'both'}),
  example('WithSelection', {}, 'selection'),
  story('Playground', attrs => {
    const demo = paginated({
      get variant() { return attrs.variant as Options['variant']; },
      get position() { return attrs.position as Options['position']; },
      get align() { return attrs.align as Options['align']; },
    });
    return () => frame([demo.render()], 700);
  }, {props: {variant: 'pages', position: 'below', align: 'center'}, argOptions: {variant: variants, position: positions, align: aligns}}),
  story('OptionsMatrix', () => () => h('div', {style: {fontFamily: 'sans-serif', maxWidth: '700px'}},
    variants.slice(0, 4).flatMap(variant => positions.slice(0, 3).flatMap(position => aligns.map(align => matrixRow(variant, position, align)))),
  )),
];

export default fixtures;
