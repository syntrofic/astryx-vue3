// Copyright (c) Meta Platforms, Inc. and affiliates.

export const richTextSamples = {
  richtext__RichTextEditorToolbar: (C, copied, pkg, h) =>
    h(copied.RichTextEditor ?? pkg.RichTextEditor, {label: 'Notes'}, {toolbar: () => h(C)}),

  richtext__RichTextEditorAutoLinkPlugin: (C, copied, pkg, h) =>
    h(copied.RichTextEditor ?? pkg.RichTextEditor, {label: 'Notes'}, {plugins: () => h(C)}),

  richtext__RichTextView: (C, _copied, _pkg, h) => h(C, {
    value: JSON.stringify({root: {
      children: [{
        children: [{
          detail: 0, format: 0, mode: 'normal', style: '', type: 'text', version: 1,
          text: 'Release notes for this version.',
        }],
        direction: 'ltr', format: '', indent: 0, textFormat: 0, textStyle: '', type: 'paragraph', version: 1,
      }],
      direction: 'ltr', format: '', indent: 0, type: 'root', version: 1,
    }}),
  }),
};
