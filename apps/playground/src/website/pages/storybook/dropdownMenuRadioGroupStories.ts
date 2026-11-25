// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import {DropdownMenuRadioGroup, DropdownMenuRadioItem} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import {menu, menuEvidence, menuPartName, story} from './dropdownMenuSatelliteHelpers';

const fixtures: readonly Fixture[] = [
  story('ControlledSelection', () => {
    const sort = ref('newest');
    const closeRequests = ref(0);
    return () => h('div', {
      'data-testid': 'dropdown-menu-radio-group-audit', 'data-close-request-count': closeRequests.value,
    }, [
      menu('Sort', () => h(DropdownMenuRadioGroup, {
        'data-testid': 'sort-group',
        value: sort.value,
        onChange: (value: string) => { sort.value = value; },
        label: 'Sort options',
        hasCloseOnSelect: false,
      }, {default: () => [
        h(DropdownMenuRadioItem, {value: 'newest', label: 'Newest first'}),
        h(DropdownMenuRadioItem, {value: 'oldest', label: 'Oldest first', description: 'Use creation date'}),
        h(DropdownMenuRadioItem, {value: 'name', label: 'Name'}),
      ]}), {
        isMenuOpen: true,
        onOpenChange: (open: boolean) => { if (!open) closeRequests.value++; },
        menuWidth: 280,
        presentation: 'popover',
      }),
    ]);
  }, {play: menuEvidence('Sort', surface => {
    const group = surface.querySelector('[role="group"][aria-label="Sort options"]');
    const rows = Array.from(group?.querySelectorAll('[role="menuitemradio"]') ?? []);
    const newest = rows.find(row => menuPartName(row) === 'Newest first');
    return rows.length === 3 && newest?.getAttribute('aria-checked') === 'true';
  })}),
];

export default fixtures;
