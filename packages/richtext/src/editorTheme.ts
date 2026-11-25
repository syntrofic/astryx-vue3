// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {EditorThemeClasses} from 'lexical';
import './editorTheme.css';

const cls = (part: string) => `astryx-richtext__${part}`;
const withDirection = (part: string, direction: string) => `${cls(part)} ${cls(direction)}`;
const block = (part: string) => withDirection(part, 'block-direction');
const container = (part: string) => withDirection(part, 'surface-direction');

export function sharedEditorTheme(): EditorThemeClasses {
  return {
    paragraph: block('paragraph'),
    markdownExtensionBlock: block('paragraph'),
    heading: {h1: block('h1'), h2: block('h2'), h3: block('h3'), h4: block('h4'), h5: block('h5'), h6: block('h6')},
    quote: block('quote'),
    list: {
      ul: container('ul'),
      ol: container('ol'),
      listitem: block('list-item'),
      nested: {listitem: block('list-item')},
      ulDepth: [0, 1, 2].map(depth => cls(`ul-marker${depth}`)),
      olDepth: [0, 1, 2].map(depth => cls(`ol-marker${depth}`)),
    },
    link: cls('link'),
    text: {
      bold: cls('text-bold'), italic: cls('text-italic'), underline: cls('text-underline'),
      strikethrough: cls('text-strikethrough'), code: cls('text-code'),
    },
    code: `${container('code')} ${cls('code-direction')} astryx-richtext-code`,
    hr: cls('hr'),
    hrSelected: cls('hr-selected'),
    markdownExtensionSelected: cls('hr-selected'),
    table: container('table'),
    tableRow: container('table-row'),
    tableCell: container('table-cell'),
    tableCellHeader: container('table-cell-header'),
    tableCellSelected: cls('table-cell-selected'),
    tableScrollableWrapper: container('table-scrollable-wrapper'),
  };
}
