// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CodeLanguage} from '@syntrofic/core/CodeBlock';
import type {VueRef} from '@syntrofic/core/composables';
import type {BaseProps} from '@syntrofic/core/BaseProps';
import type {XStyle} from '@syntrofic/core/utils';
import type {Klass, LexicalNode} from 'lexical';
import type {StyleValue, VNodeChild} from 'vue';
import type {RichTextMarkdownExtension} from './markdownExtensions';

export interface RichTextViewProps extends /* @vue-ignore */ BaseProps<HTMLDivElement> {
  /** Native root element, including while rendering the parse-error fallback. */
  containerRef?: VueRef<HTMLDivElement>;
  /** Serialized Lexical EditorState JSON. */
  value: string;
  /** Extra node types used when authoring the serialized state. */
  nodes?: ReadonlyArray<Klass<LexicalNode>>;
  /** Markdown plugins adopted when authoring extension nodes in the document. */
  markdownExtensions?: ReadonlyArray<RichTextMarkdownExtension>;
  /** CodeBlock language values that named fences may use. */
  codeLanguages?: ReadonlyArray<CodeLanguage>;
  /** Read-only plugins rendered with this view's Lexical editor context. */
  plugins?: VNodeChild;
  /** @default 'astryx-view' */
  namespace?: string;
  /** Reports a parse or render failure after the fallback is committed. */
  onParseError?: (error: Error) => void;
  /** Content shown when the serialized state cannot be read. */
  errorFallback?: VNodeChild;
  className?: string;
  xstyle?: XStyle;
  style?: StyleValue;
}
