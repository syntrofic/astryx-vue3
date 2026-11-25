// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {VNodeChild} from 'vue';
import type {BaseProps} from '@syntrofic/core/BaseProps';

export interface RichTextEditorToolbarProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  label?: string;
  headingLevels?: ReadonlyArray<'h1' | 'h2' | 'h3'>;
  size?: 'sm' | 'md' | 'lg';
  hasLink?: boolean;
  promptForUrl?: (selectedText: string) => string | null | undefined;
  hasNewTabLinks?: boolean;
  endContent?: VNodeChild;
  className?: string;
  xstyle?: BaseProps<HTMLDivElement>['xstyle'];
}
