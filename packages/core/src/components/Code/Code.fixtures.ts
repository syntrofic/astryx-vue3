// Copyright (c) Meta Platforms, Inc. and affiliates.
// Code 的 parity fixtures（docs/02 §7）。

export const fixtures = [
  {name: 'default', props: {}, slots: {default: 'const count = 0'}},
  {name: 'color-primary', props: {color: 'primary'}, slots: {default: 'const x = 1'}},
  {name: 'color-secondary', props: {color: 'secondary'}, slots: {default: 'const x = 1'}},
  {name: 'color-inherit', props: {color: 'inherit'}, slots: {default: 'const x = 1'}},
  {name: 'size-inherit', props: {size: 'inherit'}, slots: {default: 'npm run build'}},
  {
    name: 'color-secondary-size-inherit',
    props: {color: 'secondary', size: 'inherit'},
    slots: {default: 'pnpm typecheck'},
  },
  {name: 'long-token', props: {}, slots: {default: 'veryLongIdentifierWithoutAnyBreakOpportunityAtAll'}},
] as const;
