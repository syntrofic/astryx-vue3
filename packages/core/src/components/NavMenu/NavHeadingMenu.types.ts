// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {NavHeadingMenuSize} from './NavMenuContext';

export interface NavHeadingMenuProps {
  children?: VNodeChild;
  size?: NavHeadingMenuSize;
  minWidth?: number | string;
  className?: string;
  style?: CSSProperties;
  xstyle?: XStyle;
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyDownCapture?: (event: KeyboardEvent) => void;
  onPointerDown?: (event: PointerEvent) => void;
}
