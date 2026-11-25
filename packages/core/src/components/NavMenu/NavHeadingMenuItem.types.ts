// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {IconType} from '../Icon';

export interface NavHeadingMenuItemProps {
  icon?: VNodeChild | IconType;
  label: VNodeChild;
  description?: VNodeChild;
  href?: string;
  onClick?: () => void;
  onMouseDown?: (event: MouseEvent) => void;
  isDisabled?: boolean;
  className?: string;
  style?: CSSProperties;
  xstyle?: XStyle;
}
