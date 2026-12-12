// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of @astryxdesign/core 0.7.23 src/utils/textDirection.ts.
import {h, Text, type VNode, type VNodeChild} from 'vue';
import {hasStrongRightToLeft} from '../i18n/firstStrongDirection';
import '../components/InputGroup/textDirection.css';

const letter = new RegExp(String.raw`\p{Letter}`, 'u');

/** Only plain text gets a direction. Rich content belongs to the caller. */
export function cutTextDirection(value: unknown): 'ltr' | 'rtl' | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const text = String(value);
  if (!hasStrongRightToLeft(text)) return 'ltr';
  for (const ch of text) {
    if (letter.test(ch) && !hasStrongRightToLeft(ch)) return undefined;
  }
  return 'rtl';
}

export function plainSlotText(nodes: VNode[] | undefined, fallback: unknown): unknown {
  if (nodes == null) return fallback;
  return nodes.length === 1 && nodes[0]?.type === Text ? nodes[0].children : undefined;
}

export function cutTextProps(value: unknown) {
  const dir = cutTextDirection(value);
  return {dir, class: dir != null ? 'astryx-text__page-align' : undefined};
}

export function withTextDirection(content: VNodeChild, value: unknown = content): VNodeChild {
  return (typeof value === 'string' || typeof value === 'number') &&
    value !== '' && !hasStrongRightToLeft(String(value))
    ? h('span', {dir: 'ltr', class: 'astryx-text__page-align'}, [content])
    : content;
}

export function isolatedText(text: string, key?: string | number, dir?: 'ltr' | 'rtl') {
  return h('span', {
    key, dir: dir ?? (hasStrongRightToLeft(text) ? undefined : 'ltr'),
    class: 'astryx-text__isolate',
  }, text);
}
