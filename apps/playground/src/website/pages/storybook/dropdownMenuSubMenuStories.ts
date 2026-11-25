// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType, type VNodeChild} from 'vue';
import {DropdownMenuSubMenu, type DropdownMenuSubMenuPresentation, type DropdownMenuSubMenuProps} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import {item, menu, menuEvidence, menuPartName, noop, sizes, story, type Size} from './dropdownMenuSatelliteHelpers';

const presentations = ['adaptive', 'flyout', 'drill-in'] as const;

function subMenu(props: DropdownMenuSubMenuProps, rows: () => VNodeChild) {
  return h(DropdownMenuSubMenu, props, {default: rows});
}

const RowStates = defineComponent({
  props: {
    size: {type: String as PropType<Size>, default: 'md'},
    presentation: {type: String as PropType<DropdownMenuSubMenuPresentation>, default: 'adaptive'},
  },
  setup(props) {
    const open = ref(true);
    const picked = ref('none');
    const opens = ref(0);
    const closes = ref(0);
    const pick = (value: string) => () => { picked.value = value; };
    function row(options: DropdownMenuSubMenuProps, rows: () => VNodeChild) {
      return subMenu({...options, presentation: props.presentation}, rows);
    }

    return () => h('div', {
      'data-testid': 'dropdown-menu-submenu-audit',
      'data-picked': picked.value,
      'data-open-count': opens.value,
      'data-close-count': closes.value,
    }, [
      menu('Actions', () => [
        item('Rename', {onClick: pick('rename')}),
        row({
          label: 'Share', icon: 'externalLink', menuDataTestId: 'dropdown-menu-submenu-flyout',
          onOpenChange: (value: boolean) => { if (value) opens.value++; else closes.value++; },
        }, () => [
          item('Copy link', {icon: 'copy', onClick: pick('copy-link')}),
          item('Email', {onClick: pick('email')}),
          row({label: 'Embed'}, () => item('Inline frame', {onClick: pick('inline-frame')})),
        ]),
        row({label: 'Move to', description: 'Choose a folder'}, () => item('Folder A', {onClick: pick('folder-a')})),
        row({label: 'Export', hasSpinner: true}, () => null),
        row({label: 'Archive', isDisabled: true}, () => item('This year', {onClick: noop})),
        row({label: 'Send to every connected workspace, channel, and shared inbox'}, () =>
          item('All', {onClick: pick('all')}),
        ),
      ], {
        isMenuOpen: open.value,
        onOpenChange: (value: boolean) => { open.value = value; },
        menuWidth: 280,
        presentation: 'popover',
      }, props.size),
    ]);
  },
});

const fixtures: readonly Fixture[] = [
  {
    name: 'RowStates',
    view: RowStates,
    props: {size: 'md', presentation: 'adaptive'},
    argOptions: {size: sizes, presentation: presentations},
    play: menuEvidence('Actions', surface => {
      const rows = Array.from(surface.querySelectorAll('[role="menuitem"]'));
      const share = rows.find(row => menuPartName(row).startsWith('Share'));
      const archive = rows.find(row => menuPartName(row).startsWith('Archive'));
      return share?.getAttribute('aria-haspopup') === 'menu' &&
        share.getAttribute('aria-expanded') === 'false' &&
        archive?.getAttribute('aria-disabled') === 'true';
    }),
  },
  story('NodeLabelDrillIn', () => () => menu('Actions', () => [
    item('Rename', {onClick: noop}),
    subMenu({label: [h('em', 'Move'), ' to'], description: 'Pick a folder', presentation: 'drill-in'}, () => [
      item('Folder A', {onClick: noop}),
      subMenu({label: 'Archive', presentation: 'drill-in'}, () => item('2025', {onClick: noop})),
    ]),
  ], {isMenuOpen: true, onOpenChange: noop, menuWidth: 280, presentation: 'popover'})),
];

export default fixtures;
