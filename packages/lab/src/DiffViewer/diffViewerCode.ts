// Adapted from Astryx Lab DiffViewer v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {h, type VNodeChild} from 'vue';
import {buildPieces, type LineCell} from './diffViewerRows';

export function renderDiffCode(cell: LineCell): VNodeChild {
  const text = cell.line.content;
  if (!text) return '\u200b';
  if (!cell.tokens.length && !cell.emphasis.length) return text;
  const pieces = buildPieces(text, cell.tokens, cell.emphasis);
  const nodes: VNodeChild[] = [];
  for (let index = 0; index < pieces.length;) {
    const piece = pieces[index]!;
    const render = (item: typeof piece) => {
      const value = text.slice(item.start, item.end);
      return item.type ? h('span', {key: item.start, class: `astryx-token-${item.type}`}, value) : value;
    };
    if (!piece.isChanged) {
      nodes.push(render(piece));
      index++;
      continue;
    }
    const changed: VNodeChild[] = [];
    while (pieces[index]?.isChanged) changed.push(render(pieces[index++]!));
    nodes.push(h('span', {key: `change-${piece.start}`, 'data-diff-change': ''}, changed));
  }
  return nodes;
}
