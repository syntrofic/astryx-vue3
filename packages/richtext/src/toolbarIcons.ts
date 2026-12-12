// Copyright (c) Meta Platforms, Inc. and affiliates.
import {cloneVNode, h} from 'vue';
import type {ButtonContent} from '@syntrofic/core/Button';
import {getExtendedIcon, isIconGlyph, renderIconGlyph} from '@syntrofic/core/Icon';
import {useThemeName} from '@syntrofic/core/theme';

export const RICHTEXT_ICON_KEYS = {
  bold: 'richtext:bold', italic: 'richtext:italic', underline: 'richtext:underline',
  strikethrough: 'richtext:strikethrough', code: 'richtext:code', link: 'richtext:link',
  paragraph: 'richtext:paragraph', h1: 'richtext:h1', h2: 'richtext:h2', h3: 'richtext:h3',
  quote: 'richtext:quote', bullet: 'richtext:bullet', number: 'richtext:number',
  undo: 'richtext:undo', redo: 'richtext:redo',
} as const;
type ToolbarIconName = keyof typeof RICHTEXT_ICON_KEYS;
const geometry = {
  bold: 'M6 4h7a4 4 0 0 1 0 8H6zM6 12h8a4 4 0 0 1 0 8H6z',
  italic: 'M10 4h6M8 20h6M14 4l-4 16',
  underline: 'M6 4v6a6 6 0 0 0 12 0V4M5 21h14',
  strikethrough: 'M4 12h16M8 6a4 3 0 0 1 8 0M8 16a4 3 0 0 0 8 0',
  code: 'M9 8l-4 4 4 4M15 8l4 4-4 4',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5',
  quote: 'M6 17h3l2-4V7H5v6h3zM15 17h3l2-4V7h-6v6h3z',
  bullet: 'M9 6h11M9 12h11M9 18h11',
  number: 'M10 6h10M10 12h10M10 18h10',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10',
  redo: 'M15 7l5 5-5 5M20 12H9a5 5 0 0 0 0 10',
};

function fallback(name: ToolbarIconName) {
  if (name === 'paragraph' || name === 'h1' || name === 'h2' || name === 'h3') {
    return h('span', {'aria-hidden': 'true', class: 'astryx-rich-text-editor-toolbar__glyph'}, name === 'paragraph' ? '¶' : name.toUpperCase());
  }
  const children = [h('path', {
    d: geometry[name], stroke: 'currentColor', 'stroke-width': 2,
    'stroke-linecap': name === 'bold' || name === 'quote' ? undefined : 'round',
    'stroke-linejoin': ['bold', 'code', 'link', 'quote', 'undo', 'redo'].includes(name) ? 'round' : undefined,
  })];
  if (name === 'bullet') {
    for (const y of [6, 12, 18]) children.push(h('circle', {cx: 4.5, cy: y, r: 1.5, fill: 'currentColor'}));
  }
  if (name === 'number') {
    for (const [index, y] of [8, 14, 20].entries()) {
      children.push(h('text', {x: 2, y, 'font-size': 6, fill: 'currentColor'}, String(index + 1)));
    }
  }
  return h('svg', {width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true'}, children);
}

export function useToolbarIcon() {
  const theme = useThemeName();
  return (name: ToolbarIconName) => {
    const icon = getExtendedIcon(RICHTEXT_ICON_KEYS[name], fallback(name), theme.value);
    return (isIconGlyph(icon) ? cloneVNode(renderIconGlyph(icon), {width: 16, height: 16, 'aria-hidden': 'true'}) : icon) as ButtonContent;
  };
}
