// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {ContextMenu, ContextMenuItem} from '@syntrofic/core/ContextMenu';
import {Kbd} from '@syntrofic/core/Kbd';
import {DeleteIcon, ShareIcon} from '../../../templates/shared/templateIcons';
import {DocumentDuplicateIcon, PencilIcon} from './dropdownMenuStoryIcons';
import {menuAction, replayContextMenu} from './menuStorySupport';
import {overlayStory} from './overlayStoryHelpers';
import type {Fixture} from './storyCatalog';

const triggerId = 'context-menu-item-audit-trigger';
const stories: readonly Fixture[] = [
  overlayStory('States', action => () => h(ContextMenu, {'data-testid': triggerId, label: 'Document actions'}, {
    default: () => h('div', {style: {
      paddingBlock: 'var(--spacing-8)', paddingInline: 'var(--spacing-10)',
      border: '1px dashed var(--color-border-default)', borderRadius: 'var(--radius-element)',
    }}, 'Right-click for document actions'),
    'menu-content': () => [
      h(ContextMenuItem, menuAction(action, 'Edit', PencilIcon, {
        description: 'Modify this document',
        endContent: h('span', {'data-testid': 'context-menu-item-end-content'}, [h(Kbd, {keys: 'mod+e'})]),
      })),
      h(ContextMenuItem, menuAction(action, 'Share', ShareIcon)),
      h(ContextMenuItem, menuAction(action, 'Duplicate', DocumentDuplicateIcon, {isDisabled: true})),
      h(ContextMenuItem, menuAction(action, 'Delete', DeleteIcon, {variant: 'destructive'})),
    ],
  }), {layout: 'centered', play: replayContextMenu(triggerId, 'popover')}),
];

export default stories;
