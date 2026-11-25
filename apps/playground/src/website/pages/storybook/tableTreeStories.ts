// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, onBeforeUnmount, ref} from 'vue';
import {pixel, proportional, useTableTreeData, useTableTreeState, type TableColumn,
  type UseTableTreeDataConfig, type UseTableTreeStateConfig,
} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {select, sort, story, table} from './tableSatelliteStoryHelpers';

interface OrgRow extends Record<string, unknown> {
  id: string;
  name: string;
  title: string;
  team: string;
  headcount: number;
  children?: OrgRow[];
}

const orgChart: OrgRow[] = [
  {
    id: 'eng',
    name: 'Engineering',
    title: 'VP Engineering',
    team: 'Engineering',
    headcount: 48,
    children: [
      {
        id: 'eng-platform',
        name: 'Platform',
        title: 'Director',
        team: 'Engineering',
        headcount: 22,
        children: [
          {
            id: 'eng-platform-core',
            name: 'Core Services',
            title: 'Manager',
            team: 'Platform',
            headcount: 12,
            children: [
              {
                id: 'eng-platform-core-api',
                name: 'API Gateway',
                title: 'Tech Lead',
                team: 'Core Services',
                headcount: 5,
              },
              {
                id: 'eng-platform-core-data',
                name: 'Data Pipeline',
                title: 'Tech Lead',
                team: 'Core Services',
                headcount: 7,
              },
            ],
          },
          {
            id: 'eng-platform-infra',
            name: 'Infrastructure',
            title: 'Manager',
            team: 'Platform',
            headcount: 10,
          },
        ],
      },
      {
        id: 'eng-product',
        name: 'Product Engineering',
        title: 'Director',
        team: 'Engineering',
        headcount: 26,
        children: [
          {
            id: 'eng-product-web',
            name: 'Web',
            title: 'Manager',
            team: 'Product Engineering',
            headcount: 14,
          },
          {
            id: 'eng-product-mobile',
            name: 'Mobile',
            title: 'Manager',
            team: 'Product Engineering',
            headcount: 12,
          },
        ],
      },
    ],
  },
  {
    id: 'design',
    name: 'Design',
    title: 'VP Design',
    team: 'Design',
    headcount: 11,
    children: [
      {
        id: 'design-systems',
        name: 'Design Systems',
        title: 'Manager',
        team: 'Design',
        headcount: 4,
      },
      {
        id: 'design-research',
        name: 'Research',
        title: 'Manager',
        team: 'Design',
        headcount: 7,
      },
    ],
  },
  {
    id: 'ops',
    name: 'Operations',
    title: 'VP Operations',
    team: 'Operations',
    headcount: 6,
  },
];

const columns: TableColumn<OrgRow>[] = [
  {key: 'name', header: 'Group', width: proportional(2)},
  {key: 'title', header: 'Lead', width: proportional(1)},
  {key: 'team', header: 'Parent team', width: proportional(1)},
  {key: 'headcount', header: 'Headcount', width: pixel(110), align: 'end'},
];

const sortableColumns: TableColumn<OrgRow>[] = columns.map(col =>
  col.key === 'name' || col.key === 'headcount'
    ? {...col, sortable: true, sortKey: col.key}
    : col,
);

const deep = ['eng', 'eng-platform', 'eng-platform-core'];

type TreeOptions = Pick<UseTableTreeStateConfig<OrgRow>, 'data' | 'defaultExpandedIds' | 'indent' |
  'sortSiblings' | 'isItemExpandable' | 'onExpandedIdsChange'>;

function build(config: Partial<TreeOptions> = {}, options: Partial<UseTableTreeDataConfig<OrgRow>> = {}) {
  const state = useTableTreeState<OrgRow>({
    idKey: 'id',
    get data() { return config.data ?? orgChart; },
    defaultExpandedIds: config.defaultExpandedIds ?? ['eng'],
    indent: config.indent,
    sortSiblings: config.sortSiblings,
    isItemExpandable: config.isItemExpandable,
    onExpandedIdsChange: config.onExpandedIdsChange,
  });

  const tree = useTableTreeData<OrgRow>({
    get hasExpandableRows() { return state.treeConfig.hasExpandableRows; },
    get isAllExpanded() { return state.isAllExpanded; },
    getRowMeta: item => state.treeConfig.getRowMeta(item),
    onToggleItem: item => state.treeConfig.onToggleItem(item),
    onExpandAll: state.expandAll,
    onCollapseAll: state.collapseAll,
    indent: config.indent,
    ...options,
  });
  return {state, tree};
}

function example(name: string, options?: Partial<UseTableTreeDataConfig<OrgRow>>, compact = false) {
  return story(name, () => {
    const {state, tree} = build({}, options);
    return () => table(state.visibleData, columns, {tree}, compact ? {density: 'compact'} : {hasHover: true});
  });
}

const fixtures: readonly Fixture[] = [
  example('Default', {getRowLabel: item => item.name}),
  example('CompactDensity', {hasExpandAllControl: true}, true),
  story('ExpandAndCollapseAll', () => {
    const {state, tree} = build({defaultExpandedIds: deep});
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '12px'}}, [
      h('div', {style: {display: 'flex', gap: '8px'}}, [
        h('button', {type: 'button', onClick: state.expandAll}, 'Expand all'),
        h('button', {type: 'button', onClick: state.collapseAll}, 'Collapse all'),
      ]),
      table(state.visibleData, columns, {tree}, {hasHover: true}),
    ]);
  }),
  example('HeaderExpandAllControl', {hasExpandAllControl: true}),
  example('RowClickExpansion', {hasRowClickExpansion: true}),
  story('IndentSizes', () => {
    const indents = (['sm', 'md', 'lg'] as const).map(indent => ({
      indent, ...build({indent, defaultExpandedIds: deep}),
    }));
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '32px'}},
      indents.map(({indent, state, tree}) => h('div', {key: indent}, [
        h('p', {style: {marginBlockEnd: '8px', fontWeight: 600}}, 'indent="' + indent + '"'),
        table(state.visibleData, columns, {tree}),
      ])),
    );
  }),
  story('WithSelection', () => {
    const {state, tree} = build({defaultExpandedIds: ['eng', 'design']});
    const selection = select(() => state.visibleData);
    selection.selected.value = new Set(['design-systems']);
    return () => table(state.visibleData, columns, {tree, selection: selection.plugin}, {hasHover: true});
  }),
  story('WithSiblingSorting', () => {
    const sorting = sort(() => orgChart, [{sortKey: 'headcount', direction: 'descending'}]);
    const {state, tree} = build({defaultExpandedIds: ['eng', 'eng-platform'], sortSiblings: sorting.state.applySort});
    return () => table(state.visibleData, sortableColumns, {sort: sorting.plugin, tree}, {hasHover: true});
  }),
  story('LazyLoadedChildren', () => {
    const data = ref<OrgRow[]>([{id: 'remote', name: 'Remote team', title: 'Director', team: '—', headcount: 9}]);
    const loading = ref(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    onBeforeUnmount(() => clearTimeout(timer));
    const {state, tree} = build({
      get data() { return data.value; },
      defaultExpandedIds: [],
      isItemExpandable: item => item.id === 'remote',
      onExpandedIdsChange(ids) {
        const parent = data.value[0]!;
        if (!ids.has('remote') || parent.children || loading.value) return;
        loading.value = true;
        timer = setTimeout(() => {
          data.value = [{...parent, children: [
            {id: 'remote-emea', name: 'EMEA', title: 'Manager', team: 'Remote team', headcount: 5},
            {id: 'remote-apac', name: 'APAC', title: 'Manager', team: 'Remote team', headcount: 4},
          ]}];
          loading.value = false;
        }, 600);
      },
    });
    return () => h('div', {style: {display: 'flex', flexDirection: 'column', gap: '8px'}}, [
      table(state.visibleData, columns, {tree}, {hasHover: true}),
      loading.value ? h('p', 'Loading children…') : null,
    ]);
  }),
  story('FlatDataIsANoOp', () => {
    const {state, tree} = build({data: [
      {id: 'a', name: 'Engineering', title: 'VP Engineering', team: '—', headcount: 48},
      {id: 'b', name: 'Design', title: 'VP Design', team: '—', headcount: 11},
      {id: 'c', name: 'Operations', title: 'VP Operations', team: '—', headcount: 6},
    ]});
    return () => table(state.visibleData, columns, {tree}, {hasHover: true});
  }),
];

export default fixtures;
