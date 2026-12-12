// Copyright (c) Meta Platforms, Inc. and affiliates.

export {default as TransferList} from './TransferList.vue';
export {default as TransferListSelector} from './TransferListSelector.vue';
export type {
  TransferListOption, TransferListProps, TransferListSelectorCommitBehavior, TransferListSelectorProps,
} from './TransferList.types';

export const transferListVars = {
  '--transfer-list-panel-min-block-size': 'var(--transfer-list-panel-min-block-size)',
  '--transfer-list-panel-max-block-size': 'var(--transfer-list-panel-max-block-size)',
} as const;
