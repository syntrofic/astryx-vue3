// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {DropdownMenuGroup} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import {item, menu, menuEvidence, noop, story} from './dropdownMenuSatelliteHelpers';

const fixtures: readonly Fixture[] = [
  story('NamedAndUnnamedGroups', () => () => menu('Open group evidence', () => [
    h(DropdownMenuGroup, {title: 'Version history'}, {default: () => [
      item('Restore this version', {onClick: noop}),
      item('Compare with current', {onClick: noop}),
    ]}),
    h(DropdownMenuGroup, {}, {default: () => [
      item('Delete version', {variant: 'destructive', onClick: noop}),
    ]}),
  ], {presentation: 'popover'}), {
    play: menuEvidence('Open group evidence', surface => {
      const groups = surface.querySelectorAll('[role="group"]');
      const titleId = groups[0]?.getAttribute('aria-labelledby');
      return groups.length === 2 && !!titleId &&
        surface.ownerDocument.getElementById(titleId)?.textContent === 'Version history' &&
        !groups[1]?.hasAttribute('aria-labelledby');
    }, true),
  }),
];

export default fixtures;
