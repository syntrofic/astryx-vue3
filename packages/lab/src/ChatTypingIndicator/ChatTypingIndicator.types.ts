// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface ChatTypingIndicatorProps {
  /** People currently typing. Omit names to display the dots by themselves. */
  names?: string[];
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
  'data-testid'?: string;
}
