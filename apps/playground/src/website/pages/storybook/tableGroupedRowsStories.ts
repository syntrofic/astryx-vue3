// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {pixel, proportional, useTableGroupedRows, type TableColumn} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {story, table} from './tableSatelliteStoryHelpers';

const people = [
  {id: '1', name: 'Ava Chen', team: 'Design Systems', role: 'Staff Eng'},
  {id: '2', name: 'Liam Park', team: 'Design Systems', role: 'Engineer'},
  {id: '3', name: 'Zoe Vega', team: 'Design Systems', role: 'Manager'},
  {id: '4', name: 'Max Ross', team: 'Infra', role: 'Senior Eng'},
  {id: '5', name: 'Mia Cole', team: 'Infra', role: 'Engineer'},
  {id: '6', name: 'Leo Nash', team: 'Growth', role: 'PM'},
];
type Person = typeof people[number];
const columns: TableColumn<Person>[] = [
  {key: 'name', header: 'Name', width: proportional(2)}, {key: 'role', header: 'Role', width: pixel(140)},
];

function grouped(name: string, initial: string[] = [], custom = false) {
  return story(name, () => {
    const collapsed = ref(new Set(initial));
    const grouped = useTableGroupedRows({
      data: people,
      groupBy: person => person.team,
      get collapsedGroups() { return collapsed.value; },
      getRowKey: person => person.id,
      onToggleGroup(key) {
        const next = new Set(collapsed.value);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        collapsed.value = next;
      },
      ...(custom && {
        groupOrder: ['Growth', 'Infra'],
        renderGroupHeader: (key: string, count: number, hidden: boolean) => h('span', [
          h('strong', key), ' — ' + count + (count === 1 ? ' person' : ' people'), hidden ? ' (hidden)' : '',
        ]),
      }),
    });
    return () => table(grouped.data, columns, {grouped: grouped.plugin}, {idKey: grouped.idKey, hasHover: true});
  });
}

const fixtures: readonly Fixture[] = [
  grouped('Default'),
  grouped('InitiallyCollapsed', ['Infra']),
  grouped('CustomOrderAndHeader', [], true),
];

export default fixtures;
