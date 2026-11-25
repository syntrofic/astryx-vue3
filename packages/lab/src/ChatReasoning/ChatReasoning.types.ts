// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface ChatReasoningProps {
  /** Reasoning content. The default slot takes precedence when supplied. */
  children?: VNodeChild;
  /** Header label. Defaults to "Thinking". */
  label?: string;
  /** Duration shown after the label. */
  duration?: string;
  /** Show the thinking shimmer while reasoning is still streaming. */
  isStreaming?: boolean;
  /** Controlled expanded state. */
  isExpanded?: boolean;
  /** Initial expanded state for uncontrolled use. */
  defaultIsExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
