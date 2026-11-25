// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {DropdownMenuDivider} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import {item, menu, menuEvidence, story} from './dropdownMenuSatelliteHelpers';

const fixtures: readonly Fixture[] = [
  story('MenuSeparator', () => () => menu('Open divider evidence', () => [
    item('Edit'),
    h(DropdownMenuDivider, {'data-testid': 'dropdown-menu-divider-evidence'}),
    item('Delete', {variant: 'destructive'}),
  ]), {play: menuEvidence('Open divider evidence', surface =>
    surface.querySelector('[role="separator"]')?.getAttribute('aria-orientation') === 'horizontal', true,
  )}),
];

export default fixtures;
