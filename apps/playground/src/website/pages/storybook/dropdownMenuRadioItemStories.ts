// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {DropdownMenuRadioGroup, DropdownMenuRadioItem, type DropdownMenuRadioItemProps} from '@syntrofic/core/DropdownMenu';
import type {Fixture} from './storyCatalog';
import {menu, menuEvidence, sizes, type Size} from './dropdownMenuSatelliteHelpers';

const RowStates = defineComponent({
  props: {size: {type: String as PropType<Size>, default: 'md'}},
  setup(props) {
    const view = ref('board');
    const clicks = ref(0);
    const pointerMoves = ref(0);
    function row(options: DropdownMenuRadioItemProps, badge = false) {
      return h(DropdownMenuRadioItem, {
        ...options,
        onClick: () => { clicks.value++; },
        onPointermove: () => { pointerMoves.value++; },
      }, badge ? {'end-content': () => h(Badge, {label: 'Beta'})} : undefined);
    }

    return () => h('div', {
      'data-testid': 'dropdown-menu-radio-item-audit',
      'data-row-click-count': clicks.value,
      'data-row-pointer-move-count': pointerMoves.value,
    }, [
      menu('View', () => h(DropdownMenuRadioGroup, {
        value: view.value,
        onChange: (value: string) => { view.value = value; },
        label: 'View as',
        hasCloseOnSelect: false,
      }, {default: () => [
        row({value: 'board', label: 'Board', icon: 'viewColumns'}),
        row({value: 'list', label: 'List', description: 'One row per card'}),
        row({value: 'timeline', label: 'Timeline'}, true),
        row({value: 'calendar', label: 'Calendar with every scheduled milestone, review, and release date'}),
        row({value: 'archive', label: 'Archive', description: 'Requires an owner role', isDisabled: true}),
      ]}), {isMenuOpen: true, menuWidth: 300, presentation: 'popover'}, props.size),
    ]);
  },
});

const fixtures: readonly Fixture[] = [{
  name: 'RowStates',
  view: RowStates,
  props: {size: 'md'},
  argOptions: {size: sizes},
  play: menuEvidence('View', surface => {
    const rows = surface.querySelectorAll('[role="menuitemradio"]');
    return rows.length === 5 && rows[0]?.getAttribute('aria-checked') === 'true' &&
      rows[4]?.getAttribute('aria-disabled') === 'true';
  }),
}];

export default fixtures;
