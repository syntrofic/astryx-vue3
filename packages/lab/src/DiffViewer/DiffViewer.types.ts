// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {CSSProperties, VNodeChild} from 'vue';
import type {CollapsibleConfig} from '@syntrofic/core/Collapsible';
import type {CodeLanguage} from '@syntrofic/core/CodeBlock';
import type {SyntaxThemeDefinition} from '@syntrofic/core/theme/syntax';
import type {XStyle} from '@syntrofic/core/utils';
import type {DiffViewerFile, DiffViewerLineRef} from './diffTypes';
import type {DiffViewerChangeIndicator, DiffViewerInlineHighlight, DiffViewerViewMode} from './diffViewerRows';

export interface DiffViewerProps {
  file: DiffViewerFile;
  viewMode?: DiffViewerViewMode;
  language?: string | CodeLanguage;
  codeLanguages?: ReadonlyArray<CodeLanguage>;
  hasLineNumbers?: boolean;
  isWrapped?: boolean;
  changeIndicator?: DiffViewerChangeIndicator;
  inlineHighlight?: DiffViewerInlineHighlight;
  hasChangeBackground?: boolean;
  /** true or omitted starts open. A config controls the open state or its initial value. */
  collapsible?: boolean | CollapsibleConfig;
  headerEnd?: VNodeChild;
  renderLineAnnotation?: (line: DiffViewerLineRef) => VNodeChild;
  onLineNumberClick?: (line: DiffViewerLineRef, event: MouseEvent) => void;
  maxHeight?: number | string;
  syntaxTheme?: SyntaxThemeDefinition;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
