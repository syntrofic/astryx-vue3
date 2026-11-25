// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from the Astryx v0.7.17 (MIT) DiffViewer row model.
import {tokenize, type CodeLanguage, type SyntaxToken, type TokenLine} from '@syntrofic/core/CodeBlock';
import type {DiffViewerFile, DiffViewerLine, DiffViewerLineRef} from './diffTypes';
import {diffInlineRanges, type InlineRange} from './inlineDiff';

const TAB_SIZE = 2;

export type DiffViewerViewMode = 'unified' | 'split';
export type DiffViewerChangeIndicator = 'classic' | 'bars' | 'none';
export type DiffViewerInlineHighlight = 'word' | 'char' | 'none';

const EXTENSION_LANGUAGES: Record<string, string> = {
  ts: 'ts',
  mts: 'ts',
  cts: 'ts',
  tsx: 'tsx',
  js: 'js',
  mjs: 'js',
  cjs: 'js',
  jsx: 'jsx',
  json: 'json',
  html: 'html',
  htm: 'html',
  xml: 'xml',
  svg: 'svg',
  css: 'css',
  scss: 'scss',
  less: 'less',
  py: 'python',
  sh: 'bash',
  bash: 'bash',
  zsh: 'zsh',
  php: 'php',
  hack: 'hack',
  yaml: 'yaml',
  yml: 'yaml',
  md: 'markdown',
  markdown: 'markdown',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  hh: 'cpp',
  sql: 'sql',
  rs: 'rust',
  kt: 'kotlin',
  kts: 'kotlin',
  swift: 'swift',
  go: 'go',
};

/**
 * The language a file's name or extension infers: a listed value first (a
 * later entry wins), then a built-in, else plain text (CodeBlock FR13).
 */
export function inferLanguage(
  path: string | null,
  codeLanguages: ReadonlyArray<CodeLanguage> | undefined,
): string | CodeLanguage {
  if (path == null) {
    return 'plaintext';
  }
  const base = path.slice(path.lastIndexOf('/') + 1);
  const dot = base.lastIndexOf('.');
  const extension = dot > 0 ? base.slice(dot + 1).toLowerCase() : null;
  if (codeLanguages != null) {
    for (let i = codeLanguages.length - 1; i >= 0; i--) {
      const language = codeLanguages[i]!;
      if (
        language.fileNames.includes(base) ||
        (extension != null && language.fileExtensions.includes(extension))
      ) {
        return language;
      }
    }
  }
  return extension == null
    ? 'plaintext'
    : (EXTENSION_LANGUAGES[extension] ?? 'plaintext');
}

// ---------------------------------------------------------------------------
// Row model
// ---------------------------------------------------------------------------

export interface LineCell {
  line: DiffViewerLine;
  ref: DiffViewerLineRef;
  tokens: TokenLine;
  /** Changed character ranges to highlight inside the line. */
  emphasis: readonly InlineRange[];
}

/** The control that folds a replaced block's changed lines. */
export interface ReplacedBlockFold {
  hunkIndex: number;
  /** Index of the hunk cell the fold row goes before. */
  at: number;
  /** Removed plus added lines in the block. */
  changedLines: number;
  isExpanded: boolean;
}

interface HunkCells {
  cells: LineCell[];
  fold: ReplacedBlockFold | null;
}

type FoldRow = {type: 'fold'; key: string; fold: ReplacedBlockFold};

export type UnifiedRow =
  | {type: 'hunk'; key: string; header: string}
  | {type: 'line'; key: string; cell: LineCell}
  | FoldRow;

export type SplitRow =
  | {type: 'hunk'; key: string; header: string}
  | {type: 'pair'; key: string; old: LineCell | null; new: LineCell | null}
  | FoldRow;

export function lineRef(
  line: DiffViewerLine,
  hunkIndex: number,
): DiffViewerLineRef | null {
  if (line.kind === 'removed') {
    return line.oldLineNumber == null
      ? null
      : {side: 'old', lineNumber: line.oldLineNumber, line, hunkIndex};
  }
  return line.newLineNumber == null
    ? null
    : {side: 'new', lineNumber: line.newLineNumber, line, hunkIndex};
}

/**
 * Pair each run of removed lines with the run of added lines after it, line
 * by line (the same pairing split view shows), and mark what changed inside
 * each pair.
 */
function addInlineEmphasis(
  cells: LineCell[],
  granularity: 'word' | 'char',
): void {
  let i = 0;
  while (i < cells.length) {
    if (cells[i]!.line.kind !== 'removed') {
      i++;
      continue;
    }
    const removed: LineCell[] = [];
    const added: LineCell[] = [];
    while (i < cells.length && cells[i]!.line.kind === 'removed') {
      removed.push(cells[i++]!);
    }
    while (i < cells.length && cells[i]!.line.kind === 'added') {
      added.push(cells[i++]!);
    }
    const pairs = Math.min(removed.length, added.length);
    for (let r = 0; r < pairs; r++) {
      const ranges = diffInlineRanges(
        removed[r]!.line.content,
        added[r]!.line.content,
        granularity,
      );
      removed[r]!.emphasis = ranges.old;
      added[r]!.emphasis = ranges.new;
    }
  }
}

/**
 * Most changed lines a file shows before the reader asks for them. Rows are
 * not virtualized, and each row costs render time. A file with more changed
 * lines starts folded. Lines in replaced blocks do not count, because those
 * blocks fold on their own.
 */
export const MAX_UNFOLDED_CHANGED_LINES = 2000;

/**
 * Tokenize a run of hunk lines with its old and new side each as continuous
 * text, so constructs that span lines (block comments, template strings) keep
 * their paint within the run, and give each line the tokens of the side it
 * renders from.
 */
function tokenizeRun(
  lines: readonly DiffViewerLine[],
  language: string | CodeLanguage,
): TokenLine[] {
  if (language === 'plaintext') {
    return lines.map(() => []);
  }
  const sideText = (kind: 'added' | 'removed') =>
    lines
      .filter(line => line.kind !== kind)
      .map(line => line.content)
      .join('\n');
  const oldTokens = tokenize(sideText('added'), language);
  const newTokens = tokenize(sideText('removed'), language);
  let oldIndex = 0;
  let newIndex = 0;
  return lines.map(line => {
    if (line.kind === 'removed') {
      return oldTokens[oldIndex++] ?? [];
    }
    if (line.kind === 'added') {
      return newTokens[newIndex++] ?? [];
    }
    oldIndex++;
    return newTokens[newIndex++] ?? [];
  });
}

/**
 * Build each hunk's line cells. A folded replaced block keeps only the
 * context around it, and its changed lines are not tokenized.
 */
export function buildCells(
  file: DiffViewerFile,
  language: string | CodeLanguage,
  inlineHighlight: DiffViewerInlineHighlight,
  expandedBlocks: ReadonlySet<number>,
): HunkCells[] {
  return file.hunks.map((hunk, hunkIndex) => {
    const cells: LineCell[] = [];
    const addRun = (lines: readonly DiffViewerLine[]) => {
      const tokens = tokenizeRun(lines, language);
      lines.forEach((line, i) => {
        const ref = lineRef(line, hunkIndex);
        if (ref != null) {
          cells.push({line, ref, tokens: tokens[i] ?? [], emphasis: []});
        }
      });
    };

    const changeStart =
      hunk.isReplacedBlock === true
        ? hunk.lines.findIndex(line => line.kind !== 'context')
        : -1;
    if (changeStart === -1) {
      addRun(hunk.lines);
      if (inlineHighlight !== 'none') {
        addInlineEmphasis(cells, inlineHighlight);
      }
      return {cells, fold: null};
    }

    // A replaced block's removed and added lines are not edits of each
    // other, so they get no inline highlight.
    const isExpanded = expandedBlocks.has(hunkIndex);
    const changedLines = hunk.lines.filter(
      line => line.kind !== 'context',
    ).length;
    if (isExpanded) {
      addRun(hunk.lines);
      const at = cells.findIndex(cell => cell.line.kind !== 'context');
      return {
        cells,
        fold: {hunkIndex, at, changedLines, isExpanded},
      };
    }
    // Leading and trailing context are tokenized apart: the hidden lines
    // between them can open or close a comment or a string.
    addRun(hunk.lines.slice(0, changeStart));
    const at = cells.length;
    addRun(hunk.lines.slice(changeStart + changedLines));
    return {cells, fold: {hunkIndex, at, changedLines, isExpanded}};
  });
}

export function buildUnifiedRows(
  file: DiffViewerFile,
  cells: HunkCells[],
): UnifiedRow[] {
  const rows: UnifiedRow[] = [];
  file.hunks.forEach((hunk, h) => {
    rows.push({type: 'hunk', key: `h${h}`, header: hunk.header});
    const {cells: hunkCells, fold} = cells[h]!;
    hunkCells.forEach((cell, i) => {
      if (fold != null && fold.at === i) {
        rows.push({type: 'fold', key: `h${h}f`, fold});
      }
      rows.push({type: 'line', key: `h${h}l${i}`, cell});
    });
    if (fold != null && fold.at === hunkCells.length) {
      rows.push({type: 'fold', key: `h${h}f`, fold});
    }
  });
  return rows;
}

/**
 * Pair each run of removed lines with the run of added lines that follows it,
 * row by row; context lines appear on both sides of one row.
 */
export function buildSplitRows(file: DiffViewerFile, cells: HunkCells[]): SplitRow[] {
  const rows: SplitRow[] = [];
  file.hunks.forEach((hunk, h) => {
    rows.push({type: 'hunk', key: `h${h}`, header: hunk.header});
    const {cells: hunkCells, fold} = cells[h]!;
    let i = 0;
    while (i < hunkCells.length) {
      // The fold sits where a run of changes starts or ends, never inside one.
      if (fold != null && fold.at === i) {
        rows.push({type: 'fold', key: `h${h}f`, fold});
      }
      const cell = hunkCells[i]!;
      if (cell.line.kind === 'context') {
        rows.push({type: 'pair', key: `h${h}l${i}`, old: cell, new: cell});
        i++;
        continue;
      }
      const removed: LineCell[] = [];
      const added: LineCell[] = [];
      while (i < hunkCells.length && hunkCells[i]!.line.kind === 'removed') {
        removed.push(hunkCells[i++]!);
      }
      while (i < hunkCells.length && hunkCells[i]!.line.kind === 'added') {
        added.push(hunkCells[i++]!);
      }
      const count = Math.max(removed.length, added.length);
      for (let r = 0; r < count; r++) {
        rows.push({
          type: 'pair',
          key: `h${h}l${i}r${r}`,
          old: removed[r] ?? null,
          new: added[r] ?? null,
        });
      }
    }
    if (fold != null && fold.at === hunkCells.length) {
      rows.push({type: 'fold', key: `h${h}f`, fold});
    }
  });
  return rows;
}

interface Piece {
  start: number;
  end: number;
  type: string | null;
  isChanged: boolean;
}

/**
 * Cut a line into pieces at every syntax-token and inline-highlight boundary,
 * so each piece carries one token type and one changed/unchanged state.
 */
export function buildPieces(
  text: string,
  tokens: SyntaxToken[],
  emphasis: readonly InlineRange[],
): Piece[] {
  const segments: Array<{start: number; end: number; type: string | null}> = [];
  let cursor = 0;
  for (const token of tokens) {
    const start = Math.max(token.start, cursor);
    const end = Math.min(token.end, text.length);
    if (start > cursor) {
      segments.push({start: cursor, end: start, type: null});
    }
    if (end > start) {
      segments.push({start, end, type: token.type});
    }
    cursor = Math.max(cursor, end);
  }
  if (cursor < text.length) {
    segments.push({start: cursor, end: text.length, type: null});
  }

  const cuts = new Set<number>();
  for (const [start, end] of emphasis) {
    cuts.add(start);
    cuts.add(end);
  }
  const isChanged = (offset: number) =>
    emphasis.some(([start, end]) => offset >= start && offset < end);

  const pieces: Piece[] = [];
  for (const segment of segments) {
    let start = segment.start;
    for (let offset = segment.start + 1; offset < segment.end; offset++) {
      if (cuts.has(offset)) {
        pieces.push({
          start,
          end: offset,
          type: segment.type,
          isChanged: isChanged(start),
        });
        start = offset;
      }
    }
    pieces.push({
      start,
      end: segment.end,
      type: segment.type,
      isChanged: isChanged(start),
    });
  }
  return pieces;
}

export function widestLine(lines: Iterable<string>): string {
  let widest = '';
  let widestWidth = -1;
  for (const line of lines) {
    let width = 0;
    for (const char of line) {
      const code = char.codePointAt(0) ?? 0;
      width += char === '\t' ? TAB_SIZE : code >= 0x1100 ? 2 : 1;
    }
    if (width > widestWidth) {
      widest = line;
      widestWidth = width;
    }
  }
  return widest;
}
