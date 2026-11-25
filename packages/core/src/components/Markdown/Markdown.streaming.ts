// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/streaming.ts（130 行）
// + Markdown.tsx L796-L905 的 countInlineTextLength / countBlockTextLength
// + L2493-L2503 的 maxSpans 计算。

/**
 * @file Markdown.streaming.ts
 * @input 已解析的 AST（计数用）、渲染游标（分段用）、motion 令牌（span 上限用）
 * @output computeBoundaries / computeSegments / 文本长度计数 / computeMaxSpans
 * @position Markdown 流式渲染的纯逻辑层；无 Vue 依赖、SSR 安全。
 *
 * 官方把 `computeBoundaries` / `computeSegments` 放在 `Markdown/streaming.ts`
 * （纯逻辑，便于单测），把两个 count 函数与 maxSpans 放在 `Markdown.tsx`。
 * 本文件把这三组纯函数收在一处，组件（Markdown.vue）与渲染层（Markdown.render.ts）
 * 共用；DOM 契约与官方一致：`<span>` 包新增片段、稳定 key、fadeIn 动画类。
 */

import type {
  MarkdownAstBlockContent,
  MarkdownAstPhrasingContent,
} from './Markdown.ast';
import type {RuntimeExtensionNode} from './Markdown.parser';

/**
 * 由边界切分出的文本片段。
 * 每个片段要么已「settled」（完全可见），要么「fading」（带淡入动画）。
 */
export interface TextSegment {
  /** React/Vue 协调用的稳定 key；片段生命周期内不变。 */
  key: string;
  /** 片段文本内容 */
  text: string;
  /** 是否应带淡入动画 */
  fading: boolean;
}

/**
 * 根据新的已渲染文本长度更新边界环形缓冲（官方 `computeBoundaries` 逐字移植）。
 *
 * 每次已渲染文本增长时，把先前的长度压入边界；缓冲最多 `maxSpans` 项。
 * 被淘汰边界之前文本变成 settled（完全可见、无动画）。
 */
export function computeBoundaries(
  prevBoundaries: number[],
  prevRenderedLen: number,
  maxSpans: number,
): number[] {
  // 只有边界真正推进时才压入
  if (
    prevBoundaries.length === 0 ||
    prevRenderedLen > (prevBoundaries[prevBoundaries.length - 1] ?? -1)
  ) {
    const next = [...prevBoundaries, prevRenderedLen];
    while (next.length > maxSpans) {
      next.shift();
    }
    return next;
  }
  return prevBoundaries;
}

/**
 * 按边界位置把文本节点切成片段（官方 `computeSegments` 逐字移植）。
 *
 * key 稳定性保证：
 * - settled 文本固定 key `settled-{nodeKey}`
 * - 每个 fade span 固定 key `fade-{nodeKey}-b{boundaryValue}`
 * - span 的 key 创建后不再变化，直到被淘汰
 * - 边界被淘汰时其文本并入 settled 片段
 */
export function computeSegments(
  content: string,
  startOffset: number,
  boundaries: ReadonlyArray<number>,
  nodeKey: string | number,
): TextSegment[] | null {
  const endOffset = startOffset + content.length;

  if (boundaries.length === 0) {
    return null;
  }

  const oldestBoundary = boundaries[0] ?? 0;

  // 完全位于最旧边界之前 —— 全部 settled
  if (endOffset <= oldestBoundary) {
    return null;
  }

  const segments: TextSegment[] = [];
  let pos = startOffset;

  // 最旧边界之前的文本 —— settled
  if (pos < oldestBoundary && oldestBoundary < endOffset) {
    segments.push({
      key: `settled-${nodeKey}`,
      text: content.slice(0, oldestBoundary - startOffset),
      fading: false,
    });
    pos = oldestBoundary;
  }

  // 每个边界一个 span
  for (let i = 0; i < boundaries.length; i++) {
    const bStart = boundaries[i] ?? 0;
    const bEnd = i + 1 < boundaries.length ? (boundaries[i + 1] ?? endOffset) : endOffset;

    if (bStart >= endOffset || bEnd <= pos) {
      continue;
    }

    const clampedStart = Math.max(bStart, pos);
    const clampedEnd = Math.min(bEnd, endOffset);

    if (clampedStart >= clampedEnd) {
      continue;
    }

    segments.push({
      key: `fade-${nodeKey}-b${bStart}`,
      text: content.slice(clampedStart - startOffset, clampedEnd - startOffset),
      fading: true,
    });
    pos = clampedEnd;
  }

  return segments.length > 0 ? segments : null;
}

/**
 * 统计行内节点树的总文本字符数（官方 `countInlineTextLength` 逐字移植）。
 * 用于推进跨块的流式游标，也用于计算上一帧已渲染文本长度（边界坐标）。
 */
export function countInlineTextLength(
  nodes: ReadonlyArray<MarkdownAstPhrasingContent<RuntimeExtensionNode>>,
): number {
  let len = 0;
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
      case 'inlineCode':
      case 'inlineMath':
        len += node.value.length;
        break;
      case 'image':
        len += node.alt.length;
        break;
      case 'strong':
      case 'emphasis':
      case 'delete':
      case 'link':
        len += countInlineTextLength(node.children);
        break;
      case 'break':
        len += 1;
        break;
      case 'citation':
        len += 1;
        break;
      case 'extension':
        len += node.source?.length ?? 0;
        break;
    }
  }
  return len;
}

/** 统计块节点树的总文本字符数（官方 `countBlockTextLength` 逐字移植）。 */
export function countBlockTextLength(
  nodes: ReadonlyArray<MarkdownAstBlockContent<RuntimeExtensionNode>>,
): number {
  let len = 0;
  for (const node of nodes) {
    switch (node.type) {
      case 'heading':
      case 'paragraph':
        len += countInlineTextLength(node.children);
        break;
      case 'code':
      case 'math':
        len += node.value.length;
        break;
      case 'blockquote':
        len += countBlockTextLength(node.children);
        break;
      case 'list':
        for (const item of node.children) {
          len += countBlockTextLength(item.children);
        }
        break;
      case 'table':
        for (const row of node.children) {
          for (const cell of row.children) {
            len += countInlineTextLength(cell.children);
          }
        }
        break;
      case 'image':
        len += node.alt.length;
        break;
      case 'thematicBreak':
        break;
      case 'extension':
        len += node.source?.length ?? 0;
        break;
    }
  }
  return len;
}

/** 把 CSS 时长字符串（`"175ms"` / `"0.15s"`）解析成毫秒；无法解析返回 null。 */
export function parseDuration(value: string): number | null {
  const ms = value.match(/^([\d.]+)ms$/);
  if (ms) {
    return parseFloat(ms[1] ?? '');
  }
  const s = value.match(/^([\d.]+)s$/);
  if (s) {
    return parseFloat(s[1] ?? '') * 1000;
  }
  return null;
}

/**
 * 同时存活（仍在淡入）的 span 上限（官方 `Markdown.tsx` 的 maxSpans）：
 * `ceil(--duration-fast-max / tick)`，封顶 12。
 *
 * tick 与 useStreamingText 的节奏一致（`--duration-fast-min` / 10，最少 4ms），
 * 这样最旧的 span 恰好在被淘汰时结束动画。
 */
export function computeMaxSpans(
  durationFastMax: string,
  durationFastMin: string,
): number {
  const duration = parseDuration(durationFastMax) ?? 230;
  const tick = parseDuration(durationFastMin);
  const tickMs = tick != null ? Math.max(4, Math.round(tick / 10)) : 50;
  return Math.min(Math.ceil(duration / tickMs), 12);
}
