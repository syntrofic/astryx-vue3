// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {CommandPalette, CommandPaletteInput, Kbd, createStaticSource} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {replaySearchKeyboard} from './searchKeyboardStoryReplay';
import {noop, paletteStory} from './commandPaletteStoryHelpers';

const source = createStaticSource([
  {id: 'home', label: 'Go home'}, {id: 'settings', label: 'Open settings'}, {id: 'help', label: 'Open help'},
]);
const shortcut = () => h(Kbd, {keys: 'mod+k'});
const standalone = defineComponent({
  setup() {
    const value = ref('');
    return () => h('div', {style: {width: 'min(22rem, calc(100vw - 4rem))', border: '1px solid currentColor', borderRadius: '8px'}}, [
      h(CommandPaletteInput, {
        value: value.value, onValueChange: next => {value.value = next;}, hasAutoFocus: false, label: 'Search documentation',
      }, {endContent: () => h('span', {'data-testid': 'input-end-content'}, [shortcut()])}),
    ]);
  },
});
const stories: readonly Fixture[] = [
  {name: 'Standalone', view: standalone, layout: 'centered', play: replaySearchKeyboard('searchbox')},
  {
    ...paletteStory('PopupContext', () => h(CommandPalette, {isOpen: true, onOpenChange: noop, searchSource: source}, {
      input: () => h(CommandPaletteInput, {hasAutoFocus: false, label: 'Search commands'}, {endContent: shortcut}),
    }), 'centered'),
    play: replaySearchKeyboard('combobox', 'Search commands'),
  },
];
export default stories;
