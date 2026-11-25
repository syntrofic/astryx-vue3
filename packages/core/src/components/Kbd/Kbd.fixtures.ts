// Copyright (c) Meta Platforms, Inc. and affiliates.
// Kbd 的 parity fixtures（docs/02 §7）。

export const fixtures = [
  {name: 'default', props: {keys: 'mod+k'}},
  {name: 'two-keys', props: {keys: 'ctrl+shift+p'}},
  {name: 'mod-shift', props: {keys: 'mod+shift+p'}},
  {name: 'enter', props: {keys: 'enter'}},
  {name: 'backspace', props: {keys: 'backspace'}},
  {name: 'tab', props: {keys: 'tab'}},
  {name: 'escape', props: {keys: 'escape'}},
  {name: 'escape-alias', props: {keys: 'esc'}},
  {name: 'return-alias', props: {keys: 'return'}},
  {name: 'arrows', props: {keys: 'up+down+left+right'}},
  {name: 'literal-plus', props: {keys: 'shift+plus'}},
  {name: 'letters', props: {keys: 'a+b'}},
  {name: 'whitespace-and-case', props: {keys: ' MOD + K '}},
] as const;
