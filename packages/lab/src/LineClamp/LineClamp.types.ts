// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {LayerPlacement, XStyle} from '@syntrofic/core';

export interface LineClampProps {
  /** Mixed inline content, or the default slot. */
  children?: VNodeChild;
  /** Maximum lines before clamping. Zero leaves the content unclamped. */
  maxLines: number;
  /** Show the full text in an interaction-triggered tooltip. */
  hasTruncateTooltip?: boolean;
  truncateTooltipPlacement?: LayerPlacement;
  as?: 'div' | 'span' | 'p';
  xstyle?: XStyle;
  style?: CSSProperties;
  className?: string;
}
