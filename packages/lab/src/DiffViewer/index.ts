// Copyright (c) Meta Platforms, Inc. and affiliates.

export {default as DiffViewer} from './DiffViewer.vue';
export {createDiffFile, type CreateDiffFileOptions} from './createDiffFile';
export {parseUnifiedDiff} from './parseUnifiedDiff';
export type {DiffViewerProps} from './DiffViewer.types';
export type {DiffViewerChangeIndicator, DiffViewerInlineHighlight, DiffViewerViewMode} from './diffViewerRows';
export type {
  DiffViewerFile, DiffViewerFileStatus, DiffViewerHunk, DiffViewerLine, DiffViewerLineKind, DiffViewerLineRef, DiffViewerSide,
} from './diffTypes';
