// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, type VNodeChild} from 'vue';
import {Kbd} from '@syntrofic/core/Kbd';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

const row = {display: 'flex', gap: '16px', alignItems: 'center'} as const;

function keyboard(keys: string) {
  return h(Kbd, {keys});
}

function column(children: VNodeChild[], gap = '12px') {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap}}, children);
}

function label(value: string, width: string) {
  return h(Text, {type: 'label', style: {width}}, {default: () => value});
}

function body(children: VNodeChild) {
  return h(Text, {type: 'body'}, {default: () => children});
}

const specialKeys = [
  ['Escape:', 'escape', 'esc'],
  ['Enter:', 'enter', 'return'],
  ['Backspace:', 'backspace'],
  ['Tab:', 'tab'],
  ['Space:', 'space'],
  ['Arrow Keys:', 'up', 'down', 'left', 'right'],
] as const;
const modifierSymbols = [
  ['Cmd (mod):', 'mod', '⌘ on Apple platforms, Ctrl elsewhere'],
  ['Ctrl:', 'ctrl', '⌃ on Apple platforms, Ctrl elsewhere'],
  ['Alt/Option:', 'alt', '⌥ on Apple platforms, Alt elsewhere'],
  ['Shift:', 'shift', '⇧ on Apple platforms, Shift elsewhere'],
] as const;
const menuShortcuts = [
  ['Cut', 'mod+x'], ['Copy', 'mod+c'], ['Paste', 'mod+v'],
  ['Undo', 'mod+z'], ['Redo', 'mod+shift+z'],
] as const;

const stories: readonly Fixture[] = [
  {name: 'Default', props: {keys: 'k'}, fullscreenArgs: ['keys']},
  {name: 'ModifierCombinations', view: () => h('div', {style: row},
    ['mod+k', 'shift+enter', 'ctrl+c', 'alt+tab'].map(keyboard))},
  {name: 'MultipleModifiers', view: () => h('div', {style: row},
    ['mod+shift+z', 'ctrl+alt+delete', 'mod+shift+p'].map(keyboard))},
  {name: 'SpecialKeys', view: () => column(specialKeys.map(([name, ...keys]) =>
    h('div', {style: row}, [label(name, '100px'), ...keys.map(keyboard)])))},
  {name: 'SingleLetterKeys', view: () => h('div', {style: {...row, gap: '8px'}},
    ['a', 'b', 'c', 'x', 'y', 'z'].map(keyboard))},
  {name: 'AllModifierSymbols', view: () => column(modifierSymbols.map(([name, key, description]) =>
    h('div', {style: row}, [label(name, '120px'), keyboard(key),
      h(Text, {type: 'supporting'}, {default: () => description})])))},
  {name: 'InlineWithText', view: () => column([
    body(['Press ', keyboard('mod+k'), ' to open the command palette.']),
    body(['Use ', keyboard('mod+shift+p'), ' to access all commands.']),
    body(['Press ', keyboard('escape'), ' to close the dialog.']),
    body(['Navigate with ', keyboard('up'), ' and ', keyboard('down'), ' arrow keys, then press ', keyboard('enter'), ' to select.']),
  ])},
  {name: 'MenuShortcuts', view: () => h('div', {
    style: {display: 'flex', flexDirection: 'column', gap: '4px', padding: '8px', border: '1px solid #e0e0e0', borderRadius: '8px', width: '250px'},
  }, menuShortcuts.map(([name, key]) => h('div', {
    style: {display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px'},
  }, [body(name), keyboard(key)])))},
  {name: 'LargerText', title: 'Larger text', view: () => column(['default', '1.25rem', '2.5rem'].map(size => h('div', {
    'data-testid': `kbd-row-${size}`,
    style: {...row, flexWrap: 'wrap', ...(size === 'default' ? {} : {'--text-supporting-size': size})},
  }, ['mod+k', 'shift+enter', 'esc', 'up'].map(keyboard))), '16px')},
];

export default stories;
