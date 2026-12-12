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
  /** @deprecated Lab alias for src. */
  avatarSrc?: string;
}

export type CommentPinParticipant = CommentUser;

export interface CommentPinProps {
  label: string;
  participants: readonly [CommentPinParticipant, ...CommentPinParticipant[]];
  size?: CommentPinSize;
  threadCount?: number;
  unreadCount?: number;
  /** Marks the current annotation visually, without changing ARIA state. */
  isHighlighted?: boolean;
  /** @deprecated Lab selection state. Use isHighlighted for the visual ring. */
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
