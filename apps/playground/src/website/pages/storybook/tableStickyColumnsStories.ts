// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, reactive, ref} from 'vue';
import {pixel, useTableStickyColumns, type TableColumn, type UseTableStickyColumnsConfig} from '@syntrofic/core/Table';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import type {Fixture} from './storyCatalog';
import {frame, note, resize, story, table} from './tableSatelliteStoryHelpers';

const employees = [
  {id: '1', name: 'Alice Nguyen', email: 'alice@example.com', team: 'Design Systems', role: 'Staff Engineer', location: 'San Francisco', startDate: '2019-03-12', manager: 'Priya Patel', status: 'Active'},
  {id: '2', name: 'Bob Martinez', email: 'bob@example.com', team: 'Design Systems', role: 'Senior Designer', location: 'New York', startDate: '2020-07-01', manager: 'Priya Patel', status: 'Active'},
  {id: '3', name: 'Charlie Okafor', email: 'charlie@example.com', team: 'Platform', role: 'Engineering Manager', location: 'London', startDate: '2017-11-20', manager: 'Sam Lee', status: 'On leave'},
  {id: '4', name: 'Diana Rossi', email: 'diana@example.com', team: 'Platform', role: 'Staff Engineer', location: 'Remote', startDate: '2021-01-15', manager: 'Sam Lee', status: 'Active'},
  {id: '5', name: 'Ehsan Karimi', email: 'ehsan@example.com', team: 'Growth', role: 'Product Engineer', location: 'Berlin', startDate: '2022-05-30', manager: 'Mei Chen', status: 'Active'},
];
type Employee = typeof employees[number];
const columns: TableColumn<Employee>[] = [
  {key: 'name', header: 'Name', width: pixel(180)}, {key: 'email', header: 'Email', width: pixel(220)},
  {key: 'team', header: 'Team', width: pixel(180)}, {key: 'role', header: 'Role', width: pixel(200)},
  {key: 'location', header: 'Location', width: pixel(160)}, {key: 'startDate', header: 'Start date', width: pixel(140)},
  {key: 'manager', header: 'Manager', width: pixel(180)}, {key: 'status', header: 'Status', width: pixel(140)},
];
const start = {startKeys: ['name']};
const end = {endKeys: ['status']};
const neutral: DefinedTheme = {name: 'neutral', tokens: {}, __built: true};
const stone: DefinedTheme = {name: 'stone', tokens: {}, __built: true};

function toggle(label: string, action: () => void) {
  return h('button', {type: 'button', onClick: action}, label);
}

const ThemeAroundTable = defineComponent({
  setup(_props, {slots}) {
    const dark = ref(false);
    const isStone = ref(false);
    return () => h(Theme, {mode: dark.value ? 'dark' : 'system', theme: isStone.value ? stone : neutral}, {
      default: () => h('div', {style: {backgroundColor: 'var(--color-background-surface)'}}, [
        toggle('Theme dark', () => { dark.value = !dark.value; }),
        toggle('Theme stone', () => { isStone.value = !isStone.value; }),
        slots.default?.(),
      ]),
    });
  },
});

const RevealBelowOwner = defineComponent({
  setup(_props, {slots}) {
    const shown = ref(false);
    const green = ref(false);
    const cells = ref(false);
    return () => h('div', {'data-row-color': green.value ? 'green' : 'red', 'data-border-on': cells.value ? 'cells' : 'row'}, [
      toggle('Show table', () => { shown.value = !shown.value; }),
      toggle('Recolour row', () => { green.value = !green.value; }),
      toggle('Border on cells', () => { cells.value = !cells.value; }),
      shown.value ? slots.default?.() : null,
    ]);
  },
});

function example(name: string, config: UseTableStickyColumnsConfig, description: string, resizable = false) {
  return story(name, () => {
    const stickyColumns = useTableStickyColumns<Employee>(config);
    const columnResize = resizable ? resize(columns).plugin : undefined;
    return () => frame([
      note(description),
      table(employees, columns, columnResize ? {columnResize, stickyColumns} : {stickyColumns}),
    ], 720);
  });
}

const fixtures: readonly Fixture[] = [
  example('PinStart', start, "startKeys: ['name'] — scroll right to see the Name column stay pinned."),
  story('PinnedDividers', () => {
    const stickyColumns = useTableStickyColumns<Employee>(start);
    return () => h('div', {'data-testid': 'pinned-dividers', style: {maxWidth: '720px', '--color-border': 'rgb(37, 99, 235)'}}, [
      h('style', '[data-testid="pinned-dividers"] tbody tr:nth-child(2) { border-bottom: 2px solid rgb(220, 38, 38); }'),
      note("A blue theme border color on every row and an app's red 2 px border on the second row, both on the pinned Name column as you scroll."),
      table(employees, columns, {stickyColumns}),
    ]);
  }),
  story('PinnedDividersLive', () => {
    const stickyColumns = useTableStickyColumns<Employee>({...start, ...end});
    const switches = [
      {label: 'Highlight', css: 'tbody tr:nth-child(3) td { border-bottom: 2px solid rgb(22, 163, 74); }'},
      {label: 'Thick top', css: 'tbody tr:nth-child(4) td { border-top: 3px solid rgb(234, 88, 12); }'},
      {label: 'Row borders', css: 'tbody tr { border-bottom: 2px solid rgb(37, 99, 235); }'},
      {label: 'First row top', css: 'tbody tr:first-child td { border-top: 3px solid rgb(234, 88, 12); }'},
      {label: 'Token top border', css: 'tbody tr:nth-child(3) td { border-top: 3px solid var(--color-border); }'},
      {label: 'Add columns'},
    ];
    const active = reactive(new Set<string>());
    const scope = '[data-testid="pinned-dividers-live"]';
    const reduced = columns.filter(column => column.key === 'name' || column.key === 'status');
    function change(label: string) {
      if (active.has(label)) active.delete(label);
      else active.add(label);
    }
    return () => h('div', {'data-testid': 'pinned-dividers-live', style: {maxWidth: '720px'}}, [
      h('style', [
        scope + ' tbody tr:hover td { border-bottom-color: rgb(147, 51, 234); }',
        ...switches.filter(item => item.css && active.has(item.label)).map(item => scope + ' ' + item.css),
        active.has('Row borders') ? scope + ' tbody tr:hover { border-bottom-color: rgb(220, 38, 38); }' : '',
      ].join('\n')),
      h('p', {style: {marginBottom: '8px', fontSize: '14px', color: 'var(--color-text-secondary)'}},
        switches.flatMap(({label}) => [toggle(label, () => change(label)), ' ']),
      ),
      h(ThemeAroundTable, {}, {default: () => table(employees, active.has('Add columns') ? columns : reduced, {stickyColumns})}),
    ]);
  }),
  story('PinnedDividersRevealed', () => {
    const stickyColumns = useTableStickyColumns<Employee>(start);
    const scope = '[data-testid="pinned-dividers-revealed"]';
    return () => h('div', {'data-testid': 'pinned-dividers-revealed', style: {maxWidth: '720px'}}, [
      h('style', [
        'tbody tr:nth-child(2) { border-bottom: 2px solid rgb(220, 38, 38); }',
        '[data-row-color="green"] tbody tr:nth-child(2) { border-bottom-color: rgb(22, 163, 74); }',
        '[data-border-on="cells"] tbody tr:nth-child(2) { border-bottom: 0; }',
        '[data-border-on="cells"] tbody tr:nth-child(2) > td { border-bottom: 2px solid rgb(220, 38, 38); }',
        '[data-border-on="cells"][data-row-color="green"] tbody tr:nth-child(2) > td { border-bottom-color: rgb(22, 163, 74); }',
      ].map(rule => scope + ' ' + rule).join('\n')),
      h(RevealBelowOwner, {}, {default: () => table(employees, columns, {stickyColumns})}),
    ]);
  }),
  example('PinEnd', end, "endKeys: ['status'] — the Status column stays pinned to the right edge while the rest scrolls."),
  example('PinBothEdges', {startKeys: ['name', 'email'], ...end}, "startKeys: ['name', 'email'] + endKeys: ['status'] — two columns pinned left with Status pinned right."),
  example('WithColumnResize', start, 'Resize columns by dragging header edges; the pinned Name column stays sticky. Plugins compose: { columnResize, stickyColumns }.', true),
  example('NoOpEmptyConfig', {}, "useTableStickyColumns({}) — no pinned columns; the table behaves as if the plugin weren't installed."),
];

export default fixtures;
