// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {Switch} from '@syntrofic/core';
import {TransferList} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import {initial, useTransferStory} from './transferListStoryData';

const options = [
  {value: 'name', label: 'Name'}, {value: 'owner', label: 'Owner'},
  {value: 'status', label: 'Status'}, {value: 'priority', label: 'Priority'},
];
const view = defineComponent({
  name: 'TransferListDisabledStory',
  setup() {
    const {value, onChange, reorderable} = useTransferStory(initial, true);
    const disabled = ref(false);
    return () => [
      h(Switch, {label: 'Disable the list', value: disabled.value, onChange: value => {disabled.value = value;}}),
      h(TransferList, {label: 'Visible fields', options, value: value.value, onChange, reorderable, isDisabled: disabled.value}),
    ];
  },
});
const stories: readonly Fixture[] = [{name: 'Disabled', view}];
export default stories;
