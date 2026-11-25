// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';
import type {ChatEmojiOption} from '../ChatEmojiPicker';

export interface ChatReaction {
  emoji: string;
  count: number;
  isSelected?: boolean;
  label?: string;
}

export interface ChatReactionBarProps {
  reactions: ChatReaction[];
  onToggle?: (emoji: string) => void;
  onAdd?: (emoji: string) => void;
  emojis?: readonly ChatEmojiOption[];
  addLabel?: string;
  label?: string;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
  'data-testid'?: string;
}
