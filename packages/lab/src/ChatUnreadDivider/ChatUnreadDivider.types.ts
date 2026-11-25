// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface ChatUnreadDividerProps {
  label?: string;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
  'data-testid'?: string;
}
