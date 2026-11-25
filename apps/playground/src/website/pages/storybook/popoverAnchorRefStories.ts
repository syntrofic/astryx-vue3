// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, reactive, ref, shallowRef} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {usePopover} from '@syntrofic/core/Popover';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
import {overlayStory} from './overlayStoryHelpers';

const rows = ['A', 'B', 'C'];

const stories: readonly Fixture[] = [
  overlayStory('Rows', action => {
    const root = shallowRef<HTMLElement | null>(null);
    const anchorRef = shallowRef<Element | null>(null);
    const isRowBShown = ref(true);
    const value = ref('');
    const counts = reactive({shows: 0, hides: 0});
    const popover = usePopover({
      anchorRef, dialogLabel: 'Edit value', hasLightDismiss: false,
      onShow: () => { counts.shows += 1; action('Show', counts.shows); },
      onHide: () => { counts.hides += 1; action('Hide', counts.hides); },
    });

    return () => h('div', {ref: root}, [
      h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: '8px'}}, rows.map(row => h(Button, {
        key: row, label: `Edit row ${row}`,
        onClick: () => {
          anchorRef.value = root.value?.querySelector(`[data-cell="${row}"]`) ?? null;
          popover.show();
        },
      }))),
      h('table', [h('tbody', rows.map(row => h('tr', {key: row}, [
        row === 'B' && !isRowBShown.value ? h('td', {key: 'removed'}) : h('td', {
          key: 'value', 'data-cell': row, style: {padding: '8px', minWidth: '160px'},
        }, `Value ${row}`),
      ])))]),
      h('div', {style: {marginBlockStart: '240px'}}, [
        h(Button, {label: isRowBShown.value ? 'Remove row B value' : 'Restore row B value',
          onClick: () => { isRowBShown.value = !isRowBShown.value; }}),
        h('output', {'data-testid': 'counts'}, `shows ${counts.shows}, hides ${counts.hides}`),
      ]),
      popover.render(() => [
        h(TextInput, {label: 'Value', value: value.value, onChange: (next: string) => { value.value = next; }}),
        h(Button, {label: 'Delete value B', onClick: () => { isRowBShown.value = false; }}),
      ], {placement: 'below'}),
    ]);
  }),
];

export default stories;
