// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, ref} from 'vue';
import type {Fixture} from './storyCatalog';
import {item, menu, menuEvidence, menuPartName, noop, story} from './dropdownMenuSatelliteHelpers';
import {DeleteIcon, SettingsIcon} from '../../../templates/shared/templateIcons';
import {DocumentDuplicateIcon, PencilIcon} from './dropdownMenuStoryIcons';

const fixtures: readonly Fixture[] = [
  story('ItemStates', () => {
    const copied = ref(false);
    return () => menu('Open item evidence', () => [
      item('Edit project', {'data-testid': 'default-row', icon: h(PencilIcon), onClick: noop}),
      item('Duplicate project', {
        'data-testid': 'supporting-row',
        icon: h(DocumentDuplicateIcon),
        description: 'Create an editable copy',
        endContent: h('span', {'aria-live': 'polite', role: 'status'}, [
          copied.value ? 'Copied' : h('span', {'aria-hidden': true}, '⌘D'),
        ]),
        hasCloseOnSelect: false,
        onClick: () => { copied.value = true; },
      }),
      item('Delete project', {'data-testid': 'destructive-row', icon: h(DeleteIcon), variant: 'destructive', onClick: noop}),
      item('Archive unavailable', {'data-testid': 'disabled-row', isDisabled: true, onClick: noop}),
      item('Project settings', {
        'data-testid': 'link-row', icon: h(SettingsIcon), href: '/settings',
        onClick: (event: MouseEvent) => event.preventDefault(),
      }),
    ], {menuWidth: 280, presentation: 'popover'});
  }, {play: menuEvidence('Open item evidence', surface => {
    const rows = Array.from(surface.querySelectorAll('[role="menuitem"]'));
    const archive = rows.find(row => menuPartName(row) === 'Archive unavailable');
    const settings = rows.find(row => menuPartName(row) === 'Project settings');
    return rows.length === 5 && archive?.getAttribute('aria-disabled') === 'true' &&
      settings?.getAttribute('href') === '/settings';
  }, 'pointer')}),
];

export default fixtures;
