// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file highlightStyles.ts
 * @input Syntax token defaults from theme
 * @output Injects ::highlight() CSS rules + fallback token values into the
 *   document head, inside the astryx-base cascade layer; exports TOKEN_TYPES
 * @position Shared utility; consumed by CodeBlock (range 模式) 与自定义表面
 *
 * 移植自 @astryxdesign/core@0.7.17 src/CodeBlock/highlightStyles.ts（逐条保留）：
 * - `FALLBACK_TOKENS`：`:root` 上的 `--color-syntax-*` 兜底值（主题未包裹时也有颜色）；
 * - `HIGHLIGHT_STYLES`：`code::highlight(astryx-*)` 规则（CSS Custom Highlight API）
 *   + `.astryx-token-*` span 回退类；
 * - `ensureHighlightStyles()`：向 `<head>` 注入一次（幂等、SSR 安全），规则放进
 *   `astryx-base` 层，主题的 `astryx-theme` 层与无层应用 CSS 可覆盖；
 * - `TOKEN_TYPES`：映射到 highlight 名的 token 类型（与官方顺序/集合一致）。
 *
 * Vue 版差异（docs/parity/CodeBlock.md）：span 路径的颜色已静态化在
 * `codeblock-extra.css`（SSR 无 JS 注入也能上色），因此本模块只在 range 路径
 * （或消费者显式调用）时注入；注入内容与官方逐字符一致。
 *
 * SYNC: When modified, update:
 * - docs/parity/CodeBlock.md
 * - ./codeblock-extra.css（`--color-syntax-*` 兜底与 `.astryx-token-*` 的静态副本）
 */

import {syntaxTokenDefaults} from '../../theme';

/**
 * Build the fallback CSS custom properties from the syntax token defaults.
 * These provide colors when no theme explicitly sets --color-syntax-* tokens.
 * They sit in the astryx-base layer, so a theme's astryx-theme layer and
 * unlayered app CSS override them in any load order.
 */
const FALLBACK_TOKENS = `:root {\n${Object.entries(syntaxTokenDefaults)
  .map(([name, value]) => `  ${name}: ${value};`)
  .join('\n')}\n}`;

/**
 * Scoped ::highlight() rules — attached to the `code` element so the
 * browser only checks highlight ranges within code content, not the
 * entire document tree. Using `code::highlight()` instead of bare
 * `::highlight()` avoids expensive style recalc on every element.
 */
const HIGHLIGHT_STYLES = `
${FALLBACK_TOKENS}

.astryx-code-block code::highlight(astryx-keyword),
.astryx-codeeditor code::highlight(astryx-keyword) { color: var(--color-syntax-keyword); }
.astryx-code-block code::highlight(astryx-string),
.astryx-codeeditor code::highlight(astryx-string) { color: var(--color-syntax-string); }
.astryx-code-block code::highlight(astryx-comment),
.astryx-codeeditor code::highlight(astryx-comment) { color: var(--color-syntax-comment); }
.astryx-code-block code::highlight(astryx-number),
.astryx-codeeditor code::highlight(astryx-number) { color: var(--color-syntax-number); }
.astryx-code-block code::highlight(astryx-function),
.astryx-codeeditor code::highlight(astryx-function) { color: var(--color-syntax-function); }
.astryx-code-block code::highlight(astryx-type),
.astryx-codeeditor code::highlight(astryx-type) { color: var(--color-syntax-type); }
.astryx-code-block code::highlight(astryx-tag),
.astryx-codeeditor code::highlight(astryx-tag) { color: var(--color-syntax-tag); }
.astryx-code-block code::highlight(astryx-attribute),
.astryx-codeeditor code::highlight(astryx-attribute) { color: var(--color-syntax-attribute); }
.astryx-code-block code::highlight(astryx-property),
.astryx-codeeditor code::highlight(astryx-property) { color: var(--color-syntax-property); }
.astryx-code-block code::highlight(astryx-operator),
.astryx-codeeditor code::highlight(astryx-operator) { color: var(--color-syntax-operator); }
.astryx-code-block code::highlight(astryx-constant),
.astryx-codeeditor code::highlight(astryx-constant) { color: var(--color-syntax-constant); }
.astryx-code-block code::highlight(astryx-punctuation),
.astryx-codeeditor code::highlight(astryx-punctuation) { color: var(--color-syntax-punctuation); }
.astryx-code-block code::highlight(astryx-variable),
.astryx-codeeditor code::highlight(astryx-variable) { color: var(--color-syntax-variable); }

/* Span-based fallback classes — used when highlightMode='spans' or
   when the CSS Custom Highlight API is not available. */
.astryx-token-keyword         { color: var(--color-syntax-keyword); }
.astryx-token-string           { color: var(--color-syntax-string); }
.astryx-token-comment         { color: var(--color-syntax-comment); }
.astryx-token-number           { color: var(--color-syntax-number); }
.astryx-token-function       { color: var(--color-syntax-function); }
.astryx-token-type               { color: var(--color-syntax-type); }
.astryx-token-tag                 { color: var(--color-syntax-tag); }
.astryx-token-attribute     { color: var(--color-syntax-attribute); }
.astryx-token-property       { color: var(--color-syntax-property); }
.astryx-token-operator       { color: var(--color-syntax-operator); }
.astryx-token-constant       { color: var(--color-syntax-constant); }
.astryx-token-punctuation { color: var(--color-syntax-punctuation); }
.astryx-token-variable       { color: var(--color-syntax-variable); }
`;

let inserted = false;

/**
 * Injects the ::highlight() CSS rules into the document <head>.
 * Safe to call multiple times — only injects once. SSR safe: returns when
 * `document` is unavailable.
 */
export function ensureHighlightStyles(): void {
  if (inserted) {
    return;
  }
  if (typeof document === 'undefined') {
    return;
  }

  const style = document.createElement('style');
  style.setAttribute('data-astryx-highlight-styles', '');
  // An unlayered rule beats every layered rule, so the injected rules go in
  // the astryx-base layer like the rest of Core's CSS. The order statement
  // comes first, so this sheet cannot declare astryx-base before reset when
  // it loads before Core's stylesheet.
  style.textContent = `@layer reset, astryx-base, astryx-theme;\n@layer astryx-base {\n${HIGHLIGHT_STYLES}\n}`;
  document.head.appendChild(style);
  inserted = true;
}

/**
 * Token types that map to highlight names.
 * Used to create CSS.highlights entries with the `astryx-` prefix.
 */
export const TOKEN_TYPES = [
  'keyword',
  'string',
  'comment',
  'number',
  'function',
  'type',
  'tag',
  'attribute',
  'property',
  'operator',
  'constant',
  'punctuation',
  'variable',
] as const;
