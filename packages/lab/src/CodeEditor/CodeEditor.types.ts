// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties} from 'vue';
import type {TokenLine} from '@syntrofic/core/CodeBlock';
import type {XStyle} from '@syntrofic/core/utils';

export interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  label: string;
  hasLineNumbers?: boolean;
  isReadOnly?: boolean;
  placeholder?: string;
  maxHeight?: number | string;
  size?: 'sm' | 'md';
  tokenizer?: (code: string, language: string) => TokenLine[];
  escapeHint?: string;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
