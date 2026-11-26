// Copyright (c) Meta Platforms, Inc. and affiliates.
export {default as RichTextEditor} from './RichTextEditor.vue';
export type {
  RichTextEditorProps, RichTextEditorRef, RichTextEditorSize, RichTextEditorStatus, RichTextEditorStatusType,
} from './RichTextEditor.types';
export {default as RichTextView} from './RichTextView.vue';
export type {RichTextViewProps} from './RichTextView.types';
export {editorStateJSONToMarkdown, markdownToEditorStateJSON, type MarkdownSerializerOptions} from './markdownSerializers';
export {createRichTextExtension, RichTextExtensionError, type RichTextMarkdownExtension} from './markdownExtensions';
export {default as RichTextEditorToolbar} from './RichTextEditorToolbar.vue';
export type {RichTextEditorToolbarProps} from './RichTextEditorToolbar.types';
export {RICHTEXT_ICON_KEYS} from './toolbarIcons';
export {default as RichTextEditorAutoLinkPlugin} from './RichTextEditorAutoLinkPlugin.vue';
export {
  DEFAULT_LINK_MATCHERS, NEW_TAB_LINK_ATTRIBUTES, type RichTextEditorAutoLinkPluginProps,
} from './RichTextEditorAutoLinkPlugin';
export {sanitizeUrl, validateUrl} from './linkUtils';
