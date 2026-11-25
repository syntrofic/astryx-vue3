// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNode, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export type DialogHeroHeaderMediaMode = 'light' | 'dark';

export interface DialogHeroHeaderProps {
  /** Title text or custom heading. A custom heading can also use the title slot. */
  title?: string | VNode;
  /** Full-bleed media. The media slot takes precedence. */
  media?: VNodeChild;
  mediaMode?: DialogHeroHeaderMediaMode;
  isTitleHidden?: boolean;
  startContent?: VNodeChild;
  maxLines?: number;
  onOpenChange?: (isOpen: boolean) => unknown;
  hasDivider?: boolean;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
}
