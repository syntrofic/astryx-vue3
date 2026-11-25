// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/useLinkify.tsx

/**
 * @file useLinkify.ts
 * @output useLinkify —— 在纯文本里检测 URL / 邮箱 / 自定义 pattern，
 *   返回字符串和 Link VNode 组成的数组
 * @position Link 工具 hook；遵循 LinkProvider 的路由组件。
 *
 * Vue 版把官方 ReactNode[] 映射为 (string | VNode)[]（渲染模型等价）；在模板/渲染函数里
 * 用 computed 包一层即可获得响应式结果。
 */

import {h, type VNode} from 'vue';
import Link from './Link.vue';

/**
 * A custom pattern for detecting linkable text.
 */
export interface LinkifyPattern {
  /** Regex pattern to scan for all matches. */
  pattern: RegExp;
  /** Build the link URL from a regex match. */
  href: (match: RegExpMatchArray) => string;
  /** Optional: custom display text for the link. Defaults to match[0]. */
  label?: (match: RegExpMatchArray) => string;
  /** Whether the link should open in a new tab. @default false */
  isExternal?: boolean;
}

export interface UseLinkifyOptions {
  /** Custom patterns（在 builtin 之前匹配；重叠时先到先得）。 */
  patterns?: LinkifyPattern[];
  /** Whether to include built-in URL and email detection. @default true */
  hasBuiltins?: boolean;
}

// URL pattern: matches http(s) URLs
const URL_PATTERN: LinkifyPattern = {
  pattern: /https?:\/\/[^\s<>'")\]},]+/g,
  href: (match) => match[0] ?? '',
  isExternal: true,
};

// A match starts only where a local part starts. The scan then reads each run
// of local-part characters once.
const EMAIL_PATTERN: LinkifyPattern = {
  pattern:
    /(?<![a-zA-Z0-9._%+-])[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  href: (match) => `mailto:${match[0] ?? ''}`,
};

const BUILTIN_PATTERNS: LinkifyPattern[] = [URL_PATTERN, EMAIL_PATTERN];

interface ResolvedMatch {
  start: number;
  end: number;
  href: string;
  label: string;
  isExternal: boolean;
}

/**
 * Find all non-overlapping matches across all patterns.
 * Custom patterns are checked first (higher priority), then builtins.
 * First match wins for overlapping ranges.
 */
function findMatches(
  text: string,
  patterns: LinkifyPattern[],
): ResolvedMatch[] {
  const allMatches: ResolvedMatch[] = [];

  for (const p of patterns) {
    // A fresh global regex starts from zero. matchAll also advances Unicode
    // zero-width matches without splitting a surrogate pair.
    const flags = p.pattern.global ? p.pattern.flags : p.pattern.flags + 'g';
    for (const match of text.matchAll(new RegExp(p.pattern.source, flags))) {
      const start = match.index ?? 0;
      allMatches.push({
        start,
        end: start + match[0].length,
        href: p.href(match),
        label: p.label ? p.label(match) : match[0],
        isExternal: p.isExternal ?? false,
      });
    }
  }

  // Sort by start position, then by earlier pattern priority (stable sort)
  allMatches.sort((a, b) => a.start - b.start);

  // Remove overlapping matches (first wins)
  const result: ResolvedMatch[] = [];
  let lastEnd = 0;
  for (const m of allMatches) {
    if (m.start >= lastEnd) {
      result.push(m);
      lastEnd = m.end;
    }
  }

  return result;
}

/**
 * Returns plain text segments and Link VNodes for URLs, emails, and custom matches.
 *
 * @example
 * ```ts
 * const nodes = useLinkify('Visit https://example.com or email hi@example.com');
 * // <p>{nodes}</p>
 * ```
 */
export function useLinkify(
  text: string,
  options?: UseLinkifyOptions,
): Array<string | VNode> {
  const {patterns: customPatterns, hasBuiltins = true} = options ?? {};

  // Build the pattern list: custom first (higher priority), then builtins
  const allPatterns: LinkifyPattern[] = [];
  if (customPatterns) {
    allPatterns.push(...customPatterns);
  }
  if (hasBuiltins) {
    allPatterns.push(...BUILTIN_PATTERNS);
  }

  if (allPatterns.length === 0 || text.length === 0) {
    return [text];
  }

  const matches = findMatches(text, allPatterns);
  if (matches.length === 0) {
    return [text];
  }

  const nodes: Array<string | VNode> = [];
  let lastIndex = 0;

  for (let i = 0; i < matches.length; i += 1) {
    const m = matches[i];
    if (m == null) {
      continue;
    }

    // Text before this match
    if (m.start > lastIndex) {
      nodes.push(text.slice(lastIndex, m.start));
    }

    // The link
    nodes.push(
      h(
        Link,
        {key: `linkify-${i}`, href: m.href, isExternalLink: m.isExternal},
        () => m.label,
      ),
    );

    lastIndex = m.end;
  }

  // Remaining text after the last match
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}
