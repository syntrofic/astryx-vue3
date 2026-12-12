// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '../../utils';

export type CommentPinSize = 'sm' | 'md' | 'lg';

export interface CommentUser {
  id: string;
  name: string;
  kind?: 'person' | 'agent';
  href?: string;
  src?: string;
}

export type CommentPinParticipant = CommentUser & {/** @deprecated Use src. */ avatarSrc?: string};

export interface CommentPinProps {
  label: string;
  participants: readonly [CommentUser, ...CommentUser[]];
  size?: CommentPinSize;
  threadCount?: number;
  unreadCount?: number;
  /** Marks the current annotation visually, without changing ARIA state. */
  isHighlighted?: boolean;
  isDisabled?: boolean;
  onClick?: (event: MouseEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  className?: string;
  style?: CSSProperties;
  xstyle?: XStyle;
}
