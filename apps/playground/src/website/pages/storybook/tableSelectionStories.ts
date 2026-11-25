// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Pagination} from '@syntrofic/core/Pagination';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {TableSelectionToolbar, useTableSelection, useTableSelectionState,
  type TableColumn} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {frame, note, select, story, table} from './tableSatelliteStoryHelpers';
import {playBulkActions, playFloatingBulkActions, playSelectAllMatching} from './tableSelectionStoryReplays';

type User = {id: string; name: string; email: string; role: string; isLocked: boolean};
const users: User[] = [
  ['Alice', 'Engineer'], ['Bob', 'Designer'], ['Charlie', 'Manager'],
  ['Diana', 'Engineer'], ['Eve', 'Admin'],
].map(([name, role], index) => ({
  id: String(index + 1), name, email: name.toLowerCase() + '@example.com', role, isLocked: name === 'Diana',
}));
const columns: TableColumn<User>[] = [
  {key: 'name', header: 'Name'}, {key: 'email', header: 'Email'}, {key: 'role', header: 'Role'},
];

function basic(name: string, props: Record<string, unknown> = {}) {
  return story(name, () => {
    const selected = ref<ReadonlySet<string>>(new Set(name === 'WithPreselection' ? ['1', '3'] : []));
    const {selectionConfig} = useTableSelectionState<User>({
      data: users, idKey: 'id',
      get selectedKeys() { return selected.value; },
      setSelectedKeys(next) { selected.value = typeof next === 'function' ? next(selected.value) : next; },
      getIsItemSelectable: item => name !== 'NonSelectableRows' || item.role !== 'Admin',
      getIsItemEnabled: item => name !== 'DisabledRows' || !item.isLocked,
    });
    const selection = useTableSelection(selectionConfig);
    return () => {
      const count = selected.value.size;
      const captions: Record<string, string> = {
        Default: `Selected: ${count} of ${users.length}`,
        WithPreselection: `Selected: ${[...selected.value].join(', ') || 'none'}`,
        NonSelectableRows: `Admin rows have no checkbox. Selected: ${count}`,
        DisabledRows: `Locked rows (Diana) have a disabled checkbox. Select-all skips them. Selected: ${count}`,
      };
      const caption = captions[name];
      return frame([caption ? note(caption) : null, table(users, columns, {selection}, props)]);
    };
  });
}

const longUsers = Array.from({length: 40}, (_, index) => {
  const user = users[index % users.length];
  return {...user, id: `long-${index + 1}`, name: `${user.name} ${index + 1}`};
});
const centered = {maxWidth: '600px', marginInline: 'auto'};
const bulkSpace = 'calc(var(--size-element-sm) + var(--spacing-2) + var(--spacing-2) + var(--spacing-4))';
const floatingToolbar = {
  position: 'sticky', insetBlockStart: 'calc(var(--table-bulk-actions-space) + var(--spacing-4))',
  transform: 'translateY(calc(0px - var(--table-bulk-actions-space)))',
  marginBlockEnd: 'calc(var(--spacing-4) - var(--table-bulk-actions-space))',
  zIndex: 1, borderRadius: 'var(--radius-element)', boxShadow: 'var(--shadow-med)',
} as const;
function command(label: string, onClick = () => {}, key?: string) {
  return h(Button, {key, label, variant: 'ghost', onClick});
}
function metrics() {
  return h('div', {style: {
    display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 'var(--spacing-3)', marginBlockEnd: 'var(--spacing-6)',
  }}, [['Active users', '12,840'], ['Selection rate', '18.4%'], ['Pending reviews', '247']].map(([label, value]) =>
    h('div', {key: label, style: {
      padding: 'var(--spacing-4)', backgroundColor: 'var(--color-background-muted)',
      borderRadius: 'var(--radius-container)',
    }}, [h('span', {style: {display: 'block', color: 'var(--color-text-secondary)'}}, label),
      h('strong', {style: {display: 'block', marginBlockStart: 'var(--spacing-1)', color: 'var(--color-text-primary)'}}, value)])));
}
function bulk(name: string, layout: 'fixed' | 'floating') {
  const floating = layout === 'floating';
  return story(name, () => {
    const data = floating ? longUsers : users;
    const {plugin, selectionState} = select(() => data);
    return () => {
      const region = h('div', {'data-table-region': layout, style: floating ? {
        '--table-bulk-actions-space': bulkSpace,
        position: 'relative', paddingBlockStart: 'var(--table-bulk-actions-space)',
      } : {position: 'relative'}}, [
        h(TableSelectionToolbar, {selection: selectionState, 'data-layout': layout, xstyle: floating ? floatingToolbar : undefined}, {
          start: () => floating ? command('Approve') : [command('Export'), command('Delete', selectionState.clearSelection)],
        }),
        table(data, columns, {selection: plugin}, {hasHover: true}),
      ]);
      return h('div', {style: centered}, floating ? [
        h(ScrollableArea, {
          axis: 'block', label: 'Bulk actions example', overscroll: 'contain',
          xstyle: {maxBlockSize: '640px', isolation: 'isolate', scrollbarGutter: 'stable'},
        }, {default: () => [metrics(), region]}),
      ] : [region]);
    };
  }, {play: floating ? playFloatingBulkActions : playBulkActions});
}

const matchingTotal = 248;
const matchingPageSize = 5;
const roles = ['Engineer', 'Designer', 'Manager', 'Admin'];
type MatchingSelection = {isAllMatching: boolean; picked: ReadonlySet<string>; excluded: ReadonlySet<string>};
const noSelection: MatchingSelection = {isAllMatching: false, picked: new Set(), excluded: new Set()};

const selectAllMatching = story('SelectAllMatching', () => {
  const page = ref(1);
  const selection = ref(noSelection);
  const rows = computed<User[]>(() => {
    const start = (page.value - 1) * matchingPageSize;
    return Array.from({length: Math.min(matchingPageSize, matchingTotal - start)}, (_, index) => {
      const id = start + index + 1;
      return {id: `record-${id}`, name: `Record ${id}`, email: `record${id}@example.com`,
        role: roles[id % roles.length], isLocked: false};
    });
  });
  function isSelected(row: User) {
    const {isAllMatching, excluded, picked} = selection.value;
    return isAllMatching ? !excluded.has(row.id) : picked.has(row.id);
  }
  const isPageSelected = computed(() => rows.value.every(isSelected));
  function setRows(pageRows: User[], selected: boolean) {
    const current = selection.value;
    const key = current.isAllMatching ? 'excluded' : 'picked';
    const ids = new Set(current[key]);
    for (const row of pageRows) {
      if (selected !== current.isAllMatching) ids.add(row.id);
      else ids.delete(row.id);
    }
    selection.value = {...current, [key]: ids};
  }
  function toggleMatching() {
    selection.value = selection.value.isAllMatching
      ? {...noSelection, picked: new Set(rows.value.map(row => row.id))}
      : {...noSelection, isAllMatching: true};
  }
  const plugin = useTableSelection<User>({
    getIsItemSelected: isSelected,
    onSelectItem: ({item, isSelected: selected}) => setRows([item], selected),
    onSelectAll: ({isAllSelected}) => setRows(rows.value, isAllSelected),
    getIsAllSelected: () => isPageSelected.value,
    getIsIndeterminate: () => !isPageSelected.value && rows.value.some(isSelected),
    getRowLabel: row => row.name,
  });
  return () => {
    const {isAllMatching, picked, excluded} = selection.value;
    const selectedCount = isAllMatching ? matchingTotal - excluded.size : picked.size;
    return h('div', {style: centered}, [
      h(TableSelectionToolbar, {
        selection: {selectedKeys: new Set(rows.value.filter(isSelected).map(row => row.id)), selectedCount,
          hasSelection: selectedCount > 0, clearSelection: () => { selection.value = noSelection; }},
        renderSelectionLabel: count => isAllMatching
          ? excluded.size === 0 ? `All ${matchingTotal} matching selected` : `${count} of ${matchingTotal} matching selected`
          : `${count} selected`,
      }, {start: () => [
        command('Archive', undefined, 'archive'),
        isAllMatching || isPageSelected.value
          ? command(isAllMatching ? 'Select only this page' : `Select all ${matchingTotal} matching`, toggleMatching, 'scope')
          : null,
      ]}),
      table(rows.value, columns, {selection: plugin}, {hasHover: true}),
      h(Pagination, {page: page.value, totalItems: matchingTotal, pageSize: matchingPageSize,
        onChange: (value: number) => { page.value = value; }}),
    ]);
  };
}, {play: playSelectAllMatching});

export default [
  basic('Default'), basic('WithPreselection'), basic('NonSelectableRows'), basic('DisabledRows'),
  basic('Compact', {density: 'compact'}), basic('Spacious', {density: 'spacious', hasHover: true}),
  basic('WithStripedRows', {isStriped: true}), bulk('BulkActions', 'fixed'),
  bulk('BulkActionsFloating', 'floating'), selectAllMatching,
] satisfies readonly Fixture[];
