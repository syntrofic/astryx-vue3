// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '@syntrofic/core/utils';

export interface ChatEmojiOption {
  emoji: string;
  name: string;
}

export interface ChatEmojiPickerProps {
  onSelect: (emoji: string) => void;
  emojis?: readonly ChatEmojiOption[];
  label?: string;
  searchLabel?: string;
  children?: VNodeChild;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
  'data-testid'?: string;
}
