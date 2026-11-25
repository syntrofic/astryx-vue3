// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {SizeValue, XStyle} from '@syntrofic/core/utils';

export interface EmojiOption {
  emoji: string;
  name: string;
  keywords?: readonly string[];
}
export interface EmojiCategory {
  name: string;
  emojis: readonly EmojiOption[];
}
export interface EmojiPickerProps {
  onSelect: (emoji: string, option: EmojiOption) => void;
  frequentEmojis?: readonly EmojiOption[];
  categories?: readonly EmojiCategory[];
  height?: SizeValue;
  hasAutoFocus?: boolean;
  label?: string;
  searchLabel?: string;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties | string;
  'data-testid'?: string;
}
