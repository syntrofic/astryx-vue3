// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {SearchableItem, SearchSource} from './Tokenizer.types';

export interface TokenizerBottomSheetProps {
  isOpen: boolean;
  label: string;
  searchSource: SearchSource;
  value: SearchableItem[];
  maxEntries?: number;
  hasCreate: boolean;
  maxMenuItems: number;
  minQueryLength: number;
  debounceMs: number;
  emptySearchText?: unknown;
  initialQuery: string;
  onChangeQuery?: (query: string) => void;
  finalFocusRef?: {current: HTMLElement | null} | null;
}
