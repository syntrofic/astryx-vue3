// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {BaseProps} from '@syntrofic/core/BaseProps';
import type {EditorState, Klass, LexicalEditor, LexicalNode} from 'lexical';
import type {Transformer} from '@lexical/markdown';
import type {FieldStatusVariant} from '@syntrofic/core/Field';
import type {CodeLanguage} from '@syntrofic/core/CodeBlock';
import type {SizeValue, XStyle} from '@syntrofic/core/utils';
import type {RichTextMarkdownExtension} from './markdownExtensions';

export type RichTextEditorStatusType = 'warning' | 'error' | 'success';
export type RichTextEditorSize = 'sm' | 'md' | 'lg';

export interface RichTextEditorStatus {
  type: RichTextEditorStatusType;
  message?: string;
}

/** Available through the Vue component's template ref. */
export interface RichTextEditorRef {
  /** Focus the editing surface when enabled and editable. */
  focus: () => void;
  /** Reset to a single empty paragraph when enabled and editable. */
  clear: () => void;
  getEditorState: () => EditorState;
  /** Export Markdown, preserving the source of untouched imported blocks. */
  getMarkdown: () => string;
  /** Export the full document as HTML. Requires a DOM. */
  getHTML: () => string;
  getEditor: () => LexicalEditor;
}

export interface RichTextEditorOptions {
  label: string;
  isLabelHidden?: boolean;
  description?: string;
  isOptional?: boolean;
  isRequired?: boolean;
  /** Initial serialized Lexical state, read once. */
  defaultValue?: string;
  onChange?: (editorState: EditorState, editor: LexicalEditor) => void;
  placeholder?: string;
  isReadOnly?: boolean;
  isDisabled?: boolean;
  status?: RichTextEditorStatus;
  statusVariant?: FieldStatusVariant | 'tooltip';
  width?: SizeValue;
  minHeight?: SizeValue;
  labelTooltip?: string;
  size?: RichTextEditorSize;
  /** Additional node classes, registered when the editor is created. */
  nodes?: ReadonlyArray<Klass<LexicalNode>>;
  /** Edge-to-edge toolbar. Vue callers may also use the toolbar slot. */
  toolbar?: VNodeChild;
  /** Additional Vue plugins. Vue callers may also use the plugins slot. */
  plugins?: VNodeChild;
  hasMarkdownShortcuts?: boolean;
  /** Replaces the full default set for shortcuts and getMarkdown(), including
   * tables, task lists and thematic breaks. Use the same set in serializers. */
  transformers?: ReadonlyArray<Transformer>;
  markdownExtensions?: ReadonlyArray<RichTextMarkdownExtension>;
  codeLanguages?: ReadonlyArray<CodeLanguage>;
  hasAutoFocus?: boolean;
  /** Pass an empty string to omit the translated Escape then Tab hint. */
  tabEscapeHint?: string;
  /** Displays a plain-text character count and marks when it exceeds the limit. */
  maxLength?: number;
  namespace?: string;
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}

/** Native editable element attributes are forwarded to the surface. */
export type RichTextEditorProps = RichTextEditorOptions &
  Omit<BaseProps<HTMLDivElement>, keyof RichTextEditorOptions | 'defaultValue'>;
