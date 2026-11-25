// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {createReorderable} from '@syntrofic/core';
import {TextInput} from '@syntrofic/core/TextInput';
import type {ListInputColumn} from '@syntrofic/lab';
import {renderListInput} from './listInputStoryRender';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

type Guest = {id: string; name: string};
const columns: ListInputColumn<Guest>[] = [{
  key: 'name', header: 'Name',
  renderInput: ({item, label, isLabelHidden, isDisabled, updateItem}) => h(TextInput, {
    label, isLabelHidden, value: item.name, isDisabled,
    onChange: name => updateItem({...item, name}, 'name'),
  }),
}];

export default [
  story('FixedRecord', () => {
    const guests = ref<Guest[]>([{id: 'host', name: 'Host'}, {id: 'ada', name: 'Ada'}, {id: 'grace', name: 'Grace'}]);
    const reorderable = createReorderable({
      isReorderable: key => key !== 'host',
      onReorder: ({key, to}) => {
        const moved = guests.value.find(guest => guest.id === key);
        if (!moved) return;
        const rest = guests.value.filter(guest => guest !== moved);
        rest.splice(to, 0, moved);
        guests.value = rest;
      },
    });
    return () => renderListInput({
      label: 'Guests', value: guests.value, onChange: next => { guests.value = next; },
      getItemKey: guest => guest.id, createItem: () => ({id: crypto.randomUUID(), name: ''}),
      columns, itemName: 'guest', reorderable,
    });
  }, {
    async play(canvas, signal) {
      await canvas.ownerDocument.fonts?.ready;
      if (signal.aborted) return;
      const records = Array.from(canvas.querySelectorAll<HTMLElement>('[data-list-input-row]'));
      const fixed = records.filter(row => !row.querySelector('button[data-astryx-list-reorder]'));
      const left = (row: HTMLElement) => row.querySelector('[data-list-input-remove]')?.getBoundingClientRect().left ?? NaN;
      if (fixed.length !== 1 || fixed[0]?.dataset.listInputRow !== 'host') {
        throw new Error('Expected only Host to have a fixed position');
      }
      if (!records.every(row => Math.abs(left(row) - left(fixed[0]!)) <= 0.5)) {
        throw new Error('Expected the fixed record to keep the same Remove column');
      }
    },
  }),
] satisfies readonly Fixture[];
