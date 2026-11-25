// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface PageControlProps {
  totalPages: number;
  /** Current page, numbered from 1. */
  page: number;
  onChange?: (page: number) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  label?: string;
  hidesForSinglePage?: boolean;
  'data-testid'?: string;
  className?: string;
  style?: CSSProperties;
  xstyle?: XStyle;
}
