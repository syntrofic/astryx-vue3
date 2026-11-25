// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CodeBlock/grammar.ts（300 行）

/**
 * @file grammar.ts
 * @input Nothing
 * @output Shared pattern builders for CodeBlock grammars, the CodeLanguage
 *   value, createCodeLanguage, and lookups by identifier and file name
 * @position Shared utility; consumed by tokenizer.ts and the modules under
 *   languages/
 *
 * 与官方的差异（见 docs/parity/CodeBlock.md）：
 * - 官方通过 `utils/sharedRealm` 的 `sharedKey(name, version)` 取得 realm 槽
 *   （`Symbol.for('@astryxdesign/core/<name>/v<version>')`）；本仓库没有该
 *   util 目录（不在本组件写入范围），这里直接展开成同一个 `Symbol.for` 调用。
 *   **键值必须与官方逐字符一致**：parity:dom 把本包创建的 CodeLanguage 值
 *   传给官方 React 组件，官方 `isCodeLanguage` 就是按这个全局符号识别的。
 * - 其余类型 / 函数（`createCodeLanguage` / `isCodeLanguage` /
 *   `codeLanguagePainter` / `isCustomCodeLanguage` / `sameCodeLanguage` /
 *   `languageLabel` / `languageKey` / `sameCodeLanguageList` /
 *   `listedLanguage` / `listedLanguageForFile` / `defineCodeLanguage`）逐条照抄。
 */

/** One grammar rule: text matching `regex` paints as `type`. */
export type GrammarPattern = {type: string; regex: RegExp};

/** A language's rules, tried in order at each position. */
export type Grammar = {
  patterns: GrammarPattern[];
  /** SyntaxToken type that matches the element's default text color (skipped in output). */
  defaultType: string;
};

// A registered key, so a swizzled copy of this module accepts a package
// language and the package accepts a copy's.
// 官方：sharedKey('code-language', 1) === Symbol.for('@astryxdesign/core/code-language/v1')
const LANGUAGE = Symbol.for('@astryxdesign/core/code-language/v1');

/** A flat token from a custom tokenize function: absolute offsets in `code`. */
export type CodeLanguageToken = {type: string; start: number; end: number};

/** A custom language's tokenize function, the shape `tokenizer` takes. */
export type CodeLanguageTokenize = (
  code: string,
  language: string,
) => CodeLanguageToken[];

/**
 * A language value: an Astryx module from
 * `@astryxdesign/core/CodeBlock/languages/<path>`, or a custom language from
 * `createCodeLanguage`. Pass it as `language`, or list it in `codeLanguages`
 * on Markdown, RichText, and DiffViewer.
 */
export type CodeLanguage = {
  /** The identifier the label shows, such as `graphql`; shown verbatim. */
  readonly name: string;
  /** The words that name this language in `language` strings and fences. */
  readonly identifiers: ReadonlyArray<string>;
  /** File extensions (no dot) that infer this language, such as `graphql`. */
  readonly fileExtensions: ReadonlyArray<string>;
  /** Whole file names that infer this language, such as `Dockerfile`. */
  readonly fileNames: ReadonlyArray<string>;
  /**
   * A brand that is never present, so the language types of the package and
   * a swizzled copy match.
   */
  readonly '@astryxdesign/core/code-language/v1'?: never;
};

/** How a language value paints: Astryx grammar data or a custom function. */
export type CodeLanguagePainter =
  | {kind: 'grammar'; grammar: Grammar}
  | {kind: 'tokenize'; tokenize: CodeLanguageTokenize};

// 官方的私有类型用 `readonly [LANGUAGE]: true` 标记内部值；本仓库把
// `LANGUAGE` 声明为普通 `symbol`（`Symbol.for` 的返回类型），无法作为类型级
// 计算键，改用 symbol 索引签名承载同一个运行时标记。
type LanguageBrand = {[key: symbol]: unknown};

type InternalCodeLanguage = CodeLanguage &
  LanguageBrand & {
    readonly painter: () => CodeLanguagePainter;
  };

type CodeLanguageMeta = {
  name: string;
  identifiers: ReadonlyArray<string>;
  fileExtensions?: ReadonlyArray<string>;
  fileNames?: ReadonlyArray<string>;
};

function makeLanguage(
  meta: CodeLanguageMeta,
  painter: () => CodeLanguagePainter,
): CodeLanguage {
  const language: InternalCodeLanguage = {
    name: meta.name,
    identifiers: meta.identifiers,
    fileExtensions: meta.fileExtensions ?? [],
    fileNames: meta.fileNames ?? [],
    [LANGUAGE]: true,
    painter,
  };
  return language;
}

/** Make an Astryx language module from grammar data. Internal. */
export function defineCodeLanguage(
  meta: CodeLanguageMeta,
  grammar: () => Grammar,
): CodeLanguage {
  return makeLanguage(meta, () => ({kind: 'grammar', grammar: grammar()}));
}

export type CreateCodeLanguageOptions = CodeLanguageMeta & {
  /** Returns the tokens of `code`; runs synchronously. */
  tokenize: CodeLanguageTokenize;
};

/**
 * Make a custom language value from your own tokenize function. It works
 * everywhere an Astryx language module does: as `language`, and in
 * `codeLanguages` on Markdown, RichText, and DiffViewer.
 *
 * @example
 * ```
 * const zig = createCodeLanguage({
 *   name: 'zig',
 *   identifiers: ['zig'],
 *   fileExtensions: ['zig'],
 *   tokenize: zigTokens,
 * });
 * <CodeBlock language={zig} code={source} />
 * ```
 */
export function createCodeLanguage({
  tokenize,
  ...meta
}: CreateCodeLanguageOptions): CodeLanguage {
  return makeLanguage(meta, () => ({kind: 'tokenize', tokenize}));
}

/** Whether `value` is a language value. */
export function isCodeLanguage(value: unknown): value is CodeLanguage {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as LanguageBrand)[LANGUAGE] === true
  );
}

/** How a language value paints, or null for any other value. */
export function codeLanguagePainter(
  language: CodeLanguage,
): CodeLanguagePainter | null {
  const internal = language as Partial<InternalCodeLanguage>;
  return isCodeLanguage(language) && typeof internal.painter === 'function'
    ? internal.painter()
    : null;
}

/**
 * Whether `language` is a custom language (made with `createCodeLanguage`),
 * whose function runs synchronously at any length, as `tokenizer` does.
 */
export function isCustomCodeLanguage(language: string | CodeLanguage): boolean {
  return (
    typeof language !== 'string' &&
    codeLanguagePainter(language)?.kind === 'tokenize'
  );
}

/**
 * Whether two languages paint and label the same: the same value, or custom
 * languages with the same tokenize function, name, and identifiers — so an
 * inline `createCodeLanguage({...})` does not re-tokenize on every render.
 */
export function sameCodeLanguage(
  a: string | CodeLanguage,
  b: string | CodeLanguage,
): boolean {
  if (a === b) {
    return true;
  }
  if (typeof a === 'string' || typeof b === 'string') {
    return false;
  }
  const painterA = codeLanguagePainter(a);
  const painterB = codeLanguagePainter(b);
  return (
    painterA?.kind === 'tokenize' &&
    painterB?.kind === 'tokenize' &&
    painterA.tokenize === painterB.tokenize &&
    a.name === b.name &&
    a.identifiers.length === b.identifiers.length &&
    a.identifiers.every((identifier, i) => identifier === b.identifiers[i])
  );
}

/** The word a language reflects and labels: a string itself, or a value's name. */
export function languageLabel(language: string | CodeLanguage): string {
  return typeof language === 'string' ? language : language.name;
}

/** The word a language reflects as `data-language`: its first identifier. */
export function languageKey(language: string | CodeLanguage): string {
  return typeof language === 'string'
    ? language
    : (language.identifiers[0] ?? language.name);
}

/** Whether two lists name the same values in the same order. */
export function sameCodeLanguageList(
  a: ReadonlyArray<CodeLanguage> | undefined,
  b: ReadonlyArray<CodeLanguage> | undefined,
): boolean {
  if (a === b) {
    return true;
  }
  if (a == null || b == null || a.length !== b.length) {
    return false;
  }
  return a.every((language, i) => language === b[i]);
}

/** The listed value that claims `word`; a later entry wins. */
export function listedLanguage(
  languages: ReadonlyArray<CodeLanguage> | undefined,
  word: string,
): CodeLanguage | undefined {
  if (languages == null) {
    return undefined;
  }
  for (let i = languages.length - 1; i >= 0; i--) {
    if ((languages[i] as CodeLanguage).identifiers.includes(word)) {
      return languages[i];
    }
  }
  return undefined;
}

/** The listed value a file's name or extension infers; a later entry wins. */
export function listedLanguageForFile(
  languages: ReadonlyArray<CodeLanguage> | undefined,
  fileName: string,
  extension: string | null,
): CodeLanguage | undefined {
  if (languages == null) {
    return undefined;
  }
  for (let i = languages.length - 1; i >= 0; i--) {
    const language = languages[i] as CodeLanguage;
    if (
      language.fileNames.includes(fileName) ||
      (extension != null && language.fileExtensions.includes(extension))
    ) {
      return language;
    }
  }
  return undefined;
}

/** A keyword alternation from a space-separated word list. */
export const keywords = (words: string): RegExp =>
  new RegExp(`\\b(?:${words.trim().split(/\s+/).join('|')})\\b`);

export const NUMBER =
  /\b(?:0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*\.?[\d_]*(?:[eE][+-]?\d+)?)[a-zA-Z]*\b/;
export const DOUBLE_QUOTED = /"(?:[^"\\\n]|\\.)*"/;
export const SINGLE_QUOTED = /'(?:[^'\\\n]|\\.)*'/;
export const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//;
export const LINE_COMMENT = /\/\/[^\n]*/;
export const HASH_COMMENT = /#[^\n]*/;
export const CALL = /\b[a-zA-Z_$][\w$]*(?=\s*\()/;
export const TYPE_NAME = /\b[A-Z][a-zA-Z0-9_]*\b/;
export const OPERATOR = /[+\-*/%=!<>&|^~?:]+/;
// eslint-disable-next-line no-useless-escape
export const PUNCTUATION = /[{}()\[\];,.@]/;

/**
 * A C-like grammar: comments, any extra rules, strings, numbers, keywords,
 * calls, type names, operators, and punctuation, in that order.
 */
export function cLike(
  words: string,
  extra: GrammarPattern[] = [],
  comments: RegExp[] = [BLOCK_COMMENT, LINE_COMMENT],
): Grammar {
  return {
    defaultType: 'variable',
    patterns: [
      ...comments.map(regex => ({type: 'comment', regex})),
      ...extra,
      {type: 'string', regex: DOUBLE_QUOTED},
      {type: 'string', regex: SINGLE_QUOTED},
      {type: 'number', regex: NUMBER},
      {type: 'keyword', regex: keywords(words)},
      {type: 'function', regex: CALL},
      {type: 'type', regex: TYPE_NAME},
      {type: 'operator', regex: OPERATOR},
      {type: 'punctuation', regex: PUNCTUATION},
    ],
  };
}

/** A preprocessor directive at the start of a line (`#include`). */
export const DIRECTIVE = /^[ \t]*#\s*\w+/m;

export const C_WORDS =
  'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL nullptr';

export const CPP_WORDS = `${C_WORDS} alignas alignof catch class concept constexpr consteval co_await co_return co_yield decltype delete explicit export friend mutable namespace new noexcept operator override private protected public requires static_assert template this throw try typename using virtual final`;
