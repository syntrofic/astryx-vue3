// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file messageFormat.ts
 * @input ICU MessageFormat 模板 + values + locale
 * @output formatMessage / compileMessage（以及测试用的缓存重置）
 * @position i18n 的最小 ICU MessageFormat 子集实现。
 *
 * 为什么不是官方依赖：官方 `resolve.ts` 使用 `intl-messageformat@^11`；本仓库
 * AGENTS.md 禁止新增第三方依赖，因此这里实现**官方 shipped catalog 实际用到的语法子集**。
 * 对 `generated-locales/` 的 31 个 catalog 全量扫描（15924 行）确认，官方只用到：
 * - `{name}`               普通插值（`values` 里取不到时抛错，与 ICU 行为一致）
 * - `{name, number}`       `Intl.NumberFormat(locale)`（含 FileInput 的 `::group-off` 和 `::.0 group-off`）
 * - `{name, plural, …}`    `=N` 精确选择器 + `zero/one/two/few/many/other`
 *                          （`Intl.PluralRules(locale, {type:'cardinal'}).select`）+ `#` 占位
 * - `{name, selectordinal, …}`
 *                          同 plural 的选择器/offset/# 规则，但用
 *                          `Intl.PluralRules(locale, {type:'ordinal'}).select`
 * - `{name, select, …}`    字符串精确选择器 + `other`
 * - ICU 单引号转义         `''` → `'`；`'…'` 内文本原样输出
 *
 * 未实现（官方 `intl-messageformat` 支持、但 shipped catalog 不使用）：
 * `{x, date}` / `{x, time}`、富文本 tag、其他 `number` skeleton（`::currency/…`）。
 * `offset:N` 已实现（官方 catalog 未使用，但语法简单、为对齐 ICU 一并支持）。
 * 遇到这些语法会抛出明确错误，而不是静默产出错误文案；详见
 * docs/parity/InternationalizationProvider.md「已登记偏差」。
 *
 * 编译结果按模板字符串缓存（官方按 `${locale}::${message}` 缓存 IntlMessageFormat 实例；
 * 本实现的 AST 与 locale 无关，locale 相关格式化器另行缓存）。
 */

/** 编译后的 AST 节点。 */
type FormatNode =
  | {readonly type: 'text'; readonly value: string}
  | {readonly type: 'pound'}
  | {readonly type: 'arg'; readonly name: string; readonly style: 'none' | 'number'; readonly numberStyle?: NumberStyle}
  | {
      readonly type: 'plural';
      readonly name: string;
      readonly pluralType: 'cardinal' | 'ordinal';
      readonly offset: number;
      readonly cases: ReadonlyMap<string, readonly FormatNode[]>;
    }
  | {
      readonly type: 'select';
      readonly name: string;
      readonly cases: ReadonlyMap<string, readonly FormatNode[]>;
    };

type NumberStyle = 'group-off' | 'fixed-tenths';

const compileCache = new Map<string, readonly FormatNode[]>();
const numberFormatCache = new Map<string, Intl.NumberFormat>();
const pluralRulesCache = new Map<string, Intl.PluralRules>();

function numberFormat(locale: string, style?: NumberStyle): Intl.NumberFormat {
  const key = `${locale}:${style ?? ''}`;
  let format = numberFormatCache.get(key);
  if (format === undefined) {
    const options = style === 'fixed-tenths'
      ? {useGrouping: false, minimumFractionDigits: 1, maximumFractionDigits: 1}
      : style === 'group-off' ? {useGrouping: false} : undefined;
    format = new Intl.NumberFormat(locale, options);
    numberFormatCache.set(key, format);
  }
  return format;
}

function pluralRules(
  locale: string,
  type: 'cardinal' | 'ordinal',
): Intl.PluralRules {
  const key = `${locale}:${type}`;
  let rules = pluralRulesCache.get(key);
  if (rules === undefined) {
    rules = new Intl.PluralRules(locale, {type});
    pluralRulesCache.set(key, rules);
  }
  return rules;
}

/** 解析器：把模板编译成节点数组。 */
class MessageParser {
  private readonly source: string;
  private position = 0;

  constructor(source: string) {
    this.source = source;
  }

  parse(): readonly FormatNode[] {
    return this.parseNodes(false, false);
  }

  private peek(): string {
    return this.source[this.position] ?? '';
  }

  private skipWhitespace(): void {
    while (/\s/.test(this.peek())) {
      this.position += 1;
    }
  }

  private expect(character: string): void {
    this.skipWhitespace();
    if (this.peek() !== character) {
      throw new Error(
        `astryx-i18n: expected "${character}" at index ${this.position} in ${JSON.stringify(this.source)}`,
      );
    }
    this.position += 1;
  }

  /** 读取直到 `,` / `}` / `{` / 空白 的标识符或选择器。 */
  private readIdentifier(): string {
    const start = this.position;
    while (this.position < this.source.length) {
      const character = this.source[this.position]!;
      if (character === ',' || character === '}' || character === '{' || /\s/.test(character)) {
        break;
      }
      this.position += 1;
    }
    return this.source.slice(start, this.position);
  }

  /** 读取一段单引号文本：ICU 的 `''` → `'`，`'…'` 内文本不解析。 */
  private readQuoted(inPlural: boolean): string {
    // 当前位置是 `'`
    if (this.source[this.position + 1] === "'") {
      this.position += 2;
      return "'";
    }
    const next = this.source[this.position + 1] ?? '';
    if (next !== '{' && next !== '}' && next !== '<' && next !== '>' && !(inPlural && next === '#')) {
      // 单引号后面不是特殊字符时，就是普通字符（ICU 旧式 apostrophe 规则）。
      this.position += 1;
      return "'";
    }
    this.position += 1;
    let text = '';
    while (this.position < this.source.length) {
      const character = this.source[this.position]!;
      if (character === "'") {
        if (this.source[this.position + 1] === "'") {
          text += "'";
          this.position += 2;
          continue;
        }
        this.position += 1;
        return text;
      }
      text += character;
      this.position += 1;
    }
    // 未闭合的引号：ICU 把剩余部分当字面量。
    return text;
  }

  /**
   * @param inPlural 是否位于 plural 分支内（决定 `#` 是否特殊）
   * @param inBranch 是否位于分支内（`}` 是结束符而不是普通文本）
   */
  private parseNodes(inPlural: boolean, inBranch: boolean): FormatNode[] {
    const nodes: FormatNode[] = [];
    let text = '';
    const flushText = (): void => {
      if (text.length > 0) {
        nodes.push({type: 'text', value: text});
        text = '';
      }
    };
    while (this.position < this.source.length) {
      const character = this.source[this.position]!;
      if (character === '}' && inBranch) {
        break;
      }
      if (character === "'") {
        text += this.readQuoted(inPlural);
        continue;
      }
      if (character === '{') {
        flushText();
        nodes.push(this.readArgument());
        continue;
      }
      if (character === '#' && inPlural) {
        flushText();
        nodes.push({type: 'pound'});
        this.position += 1;
        continue;
      }
      text += character;
      this.position += 1;
    }
    flushText();
    return nodes;
  }

  private readArgument(): FormatNode {
    this.position += 1; // `{`
    this.skipWhitespace();
    const name = this.readIdentifier();
    if (name.length === 0) {
      throw new Error(
        `astryx-i18n: empty argument name at index ${this.position} in ${JSON.stringify(this.source)}`,
      );
    }
    this.skipWhitespace();
    if (this.peek() === '}') {
      this.position += 1;
      return {type: 'arg', name, style: 'none'};
    }
    this.expect(',');
    this.skipWhitespace();
    const formatType = this.readIdentifier();
    this.skipWhitespace();
    if (formatType === 'number') {
      if (this.peek() === '}') {
        this.position += 1;
        return {type: 'arg', name, style: 'number'};
      }
      this.expect(',');
      const end = this.source.indexOf('}', this.position);
      const skeleton = end >= 0 ? this.source.slice(this.position, end).trim() : '';
      const match = /^::\s*(group-off|\.0\s+group-off|group-off\s+\.0)$/.exec(skeleton);
      if (!match) {
        throw new Error(
          `astryx-i18n: number skeleton/style is not supported in ${JSON.stringify(this.source)}`,
        );
      }
      this.position = end + 1;
      return {type: 'arg', name, style: 'number', numberStyle: match[1] === 'group-off' ? 'group-off' : 'fixed-tenths'};
    }
    if (
      formatType === 'plural' ||
      formatType === 'selectordinal' ||
      formatType === 'select'
    ) {
      this.expect(',');
      const isPlural = formatType !== 'select';
      const {cases, offset} = this.readCases(formatType, isPlural);
      if (isPlural) {
        return {
          type: 'plural',
          name,
          pluralType: formatType === 'selectordinal' ? 'ordinal' : 'cardinal',
          offset,
          cases,
        };
      }
      return {type: 'select', name, cases};
    }
    throw new Error(
      `astryx-i18n: unsupported ICU format type "${formatType}" in ${JSON.stringify(this.source)}`,
    );
  }

  private readCases(
    formatType: 'plural' | 'selectordinal' | 'select',
    inPlural: boolean,
  ): {cases: Map<string, readonly FormatNode[]>; offset: number} {
    const cases = new Map<string, readonly FormatNode[]>();
    const selectors = new Set<string>();
    const isPlural = formatType !== 'select';
    let offset = 0;
    let allowOffset = isPlural;
    for (;;) {
      this.skipWhitespace();
      if (this.peek() === '}') {
        this.position += 1;
        break;
      }
      if (this.peek() === '') {
        throw new Error(
          `astryx-i18n: unterminated ${formatType} in ${JSON.stringify(this.source)}`,
        );
      }
      let selector = this.readIdentifier();
      if (allowOffset && selector.startsWith('offset:')) {
        let offsetText = selector.slice('offset:'.length);
        if (offsetText.length === 0) {
          this.skipWhitespace();
          offsetText = this.readIdentifier();
        }
        if (!/^[+-]?\d+$/.test(offsetText)) {
          throw new Error(
            `astryx-i18n: invalid plural offset "${selector}" in ${JSON.stringify(this.source)}`,
          );
        }
        const parsed = Number(offsetText);
        if (!Number.isSafeInteger(parsed)) {
          throw new Error(
            `astryx-i18n: invalid plural offset "${selector}" in ${JSON.stringify(this.source)}`,
          );
        }
        offset = parsed;
        allowOffset = false;
        continue;
      }
      if (isPlural && selector.startsWith('=')) {
        // `=N` 是精确选择器；保留源码拼写（`=01` 与 `=1` 是两个键），
        // 但数值部分必须像官方 parser 一样是 safe integer。小数点、空格或
        // 其它后缀在这里就是 parse error，而不是另类的字符串键。
        const digits = selector.slice(1);
        if (!/^[+-]?\d+$/.test(digits) || !Number.isSafeInteger(Number(digits))) {
          throw new Error(
            `astryx-i18n: invalid plural selector "${selector}" in ${JSON.stringify(this.source)}`,
          );
        }
      }
      if (selector.length === 0) {
        throw new Error(
          `astryx-i18n: empty selector at index ${this.position} in ${JSON.stringify(this.source)}`,
        );
      }
      if (selectors.has(selector)) {
        throw new Error(
          `astryx-i18n: duplicate selector "${selector}" in ${JSON.stringify(this.source)}`,
        );
      }
      selectors.add(selector);
      this.expect('{');
      // `#` 只在当前 plural/selectordinal 分支的消息文本中特殊；进入 select
      // 分支后恢复字面量（intl-messageformat 的 parentArgType 语义），外层
      // plural 的 `#` 不会穿过 select 继承。
      const branch = this.parseNodes(inPlural, true);
      this.expect('}');
      cases.set(selector, branch);
      allowOffset = false;
    }
    if (!cases.has('other')) {
      throw new Error(
        `astryx-i18n: missing required "other" selector in ${JSON.stringify(this.source)}`,
      );
    }
    return {cases, offset};
  }
}

/** 编译一个 ICU 模板（按模板字符串缓存，locale 无关）。 */
export function compileMessage(message: string): readonly FormatNode[] {
  let nodes = compileCache.get(message);
  if (nodes === undefined) {
    nodes = new MessageParser(message).parse();
    compileCache.set(message, nodes);
  }
  return nodes;
}

interface RenderContext {
  readonly locale: string;
  readonly values: Record<string, unknown>;
  /** 最近的 plural 分支的数值（`#` 用）；不在 plural 分支内时为 undefined。 */
  readonly pluralNumber: number | undefined;
}

function formatNumberValue(locale: string, value: unknown, style?: NumberStyle): string {
  // `Intl.NumberFormat.format` performs the same numeric coercion as the
  // official formatter. Keep bigint intact: converting it to number first
  // loses integer precision above 2^53.
  return numberFormat(locale, style).format(value as number);
}

function renderNodes(nodes: readonly FormatNode[], context: RenderContext): string {
  let output = '';
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        output += node.value;
        break;
      case 'pound':
        output +=
          context.pluralNumber === undefined
            ? ''
            : numberFormat(context.locale).format(context.pluralNumber);
        break;
      case 'arg': {
        if (!(node.name in context.values)) {
          throw new Error(`astryx-i18n: missing value "${node.name}" for message argument`);
        }
        const value = context.values[node.name];
        if (node.style === 'number') {
          output += formatNumberValue(context.locale, value, node.numberStyle);
        } else if (
          !value ||
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'bigint'
        ) {
          // intl-messageformat writes falsy non-number argument values
          // (undefined/null/false) as empty strings.
          output +=
            typeof value === 'string' ||
            typeof value === 'number' ||
            typeof value === 'bigint'
              ? String(value)
              : '';
        } else {
          output += String(value);
        }
        break;
      }
      case 'plural': {
        if (!(node.name in context.values)) {
          throw new Error(`astryx-i18n: missing value "${node.name}" for plural argument`);
        }
        const value = context.values[node.name];
        // intl-messageformat compares exact selectors by the value's raw key
        // string (`=${value}`), before numeric coercion. Thus numeric 1 does
        // not match `=01`, while the string value "01" does.
        let branch = node.cases.get(`=${value as string}`);
        const numericValue =
          typeof value === 'bigint' ? Number(value) : (value as number);
        const offsetValue = numericValue - node.offset;
        if (branch === undefined) {
          branch = node.cases.get(
            pluralRules(context.locale, node.pluralType).select(offsetValue),
          );
        }
        if (branch === undefined) {
          branch = node.cases.get('other');
        }
        if (branch === undefined) {
          throw new Error(`astryx-i18n: no plural case matched "${node.name}"`);
        }
        output += renderNodes(branch, {...context, pluralNumber: offsetValue});
        break;
      }
      case 'select': {
        if (!(node.name in context.values)) {
          throw new Error(`astryx-i18n: missing value "${node.name}" for select argument`);
        }
        const value = context.values[node.name];
        const branch =
          node.cases.get(String(value)) ?? node.cases.get('other');
        if (branch === undefined) {
          throw new Error(`astryx-i18n: no select case matched "${node.name}"`);
        }
        // intl-messageformat does not carry the outer plural value through a
        // select branch: `#` there is a literal parsed in the select context.
        output += renderNodes(branch, {...context, pluralNumber: undefined});
        break;
      }
    }
  }
  return output;
}

/**
 * 格式化一条 ICU MessageFormat 模板。
 *
 * 与官方 `getResolve` 一致：`values === undefined` 时**不做任何解析**，直接返回模板
 * （官方 resolve.ts 的快速路径；避免为纯静态文案启动格式化器）。
 */
export function formatMessage(
  message: string,
  values: Record<string, unknown> | undefined,
  locale: string,
): string {
  if (values === undefined) {
    return message;
  }
  return renderNodes(compileMessage(message), {
    locale,
    values,
    pluralNumber: undefined,
  });
}

/** 清空内部缓存。测试专用。 @internal */
export function __resetMessageFormatCacheForTests(): void {
  compileCache.clear();
  numberFormatCache.clear();
  pluralRulesCache.clear();
}
