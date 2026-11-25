// Copyright (c) Meta Platforms, Inc. and affiliates.
// Blockquote 的 parity fixtures（docs/02 §7）。

export const fixtures = [
  {
    name: 'default',
    props: {},
    slots: {default: 'Design is not just what it looks like. Design is how it works.'},
  },
  {
    name: 'with-cite',
    props: {cite: 'Steve Jobs'},
    slots: {default: 'Design is not just what it looks like and feels like.'},
  },
  {
    name: 'empty-cite',
    props: {cite: ''},
    slots: {default: 'No attribution rendered for an empty string'},
  },
  {
    name: 'numeric-cite',
    props: {cite: 2026},
    slots: {default: 'Numeric attribution'},
  },
] as const;
