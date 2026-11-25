// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '@syntrofic/core';

export type CommentPinSize = 'sm' | 'md' | 'lg';

export interface CommentPinParticipant {
  id: string;
  name: string;
  avatarSrc?: string;
}

export interface CommentPinProps {
  label: string;
  participants: readonly [CommentPinParticipant, ...CommentPinParticipant[]];
  size?: CommentPinSize;
  threadCount?: number;
  unreadCount?: number;
  isSelected?: boolean;
  isDimmed?: boolean;
  isResolved?: boolean;
  isDisabled?: boolean;
  onClick?: (event: MouseEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  className?: string;
  style?: CSSProperties;
  xstyle?: XStyle;
}
