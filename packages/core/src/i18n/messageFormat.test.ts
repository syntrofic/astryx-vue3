// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * messageFormat 单元测试：ICU MessageFormat 子集（官方 intl-messageformat 的等价面）。
 * 覆盖 shipped catalog 实际使用的语法：{name} / {name, number} / plural（含 =N、#、
 * offset、嵌套）/ select / ICU 单引号转义；以及明确不支持语法的报错。
 */

import {beforeEach, describe, expect, it} from 'vitest';
import {
  __resetMessageFormatCacheForTests,
  compileMessage,
  formatMessage,
} from './messageFormat';

beforeEach(() => {
  __resetMessageFormatCacheForTests();
});

describe('formatMessage — 基础插值', () => {
  it('values 为 undefined 时原样返回模板（官方 resolve 的快速路径）', () => {
    expect(formatMessage('Hello {name}', undefined, 'en')).toBe('Hello {name}');
  });

  it('替换 {name} 插值', () => {
    expect(formatMessage('Hello {name}', {name: 'Ada'}, 'en')).toBe('Hello Ada');
  });

  it('缺失插值变量时抛错（与 ICU 行为一致）', () => {
    expect(() => formatMessage('Hello {name}', {}, 'en')).toThrow(/missing value "name"/);
  });

  it('已提供但为 undefined/null/false 的普通插值输出空串', () => {
    expect(formatMessage('Hello {name}', {name: undefined}, 'en')).toBe('Hello ');
    expect(formatMessage('Hello {name}', {name: null}, 'en')).toBe('Hello ');
    expect(formatMessage('Hello {name}', {name: false}, 'en')).toBe('Hello ');
  });

  it('# 在 plural 分支外是普通字符', () => {
    expect(formatMessage('a # b', {}, 'en')).toBe('a # b');
  });
});

describe('formatMessage — number', () => {
  it('使用 Intl.NumberFormat(locale)', () => {
    expect(formatMessage('{count, number} items', {count: 1234}, 'en')).toBe(
      `${new Intl.NumberFormat('en').format(1234)} items`,
    );
    expect(formatMessage('{count, number} items', {count: 1234}, 'fr-FR')).toBe(
      `${new Intl.NumberFormat('fr-FR').format(1234)} items`,
    );
  });

  it('文本中的数字字符串也能格式化', () => {
    expect(formatMessage('{count, number} items', {count: '2500'}, 'en')).toBe(
      `${new Intl.NumberFormat('en').format(2500)} items`,
    );
  });

  it('非数字字符串输出 NaN，bigint 不经过 number 精度损失', () => {
    expect(formatMessage('{count, number}', {count: 'abc'}, 'en')).toBe('NaN');
    expect(formatMessage('{count, number}', {count: 9007199254740993n}, 'en')).toBe(
      new Intl.NumberFormat('en').format(9007199254740993n),
    );
  });
});

describe('formatMessage — plural', () => {
  const ITEMS = '{count, plural, one {# item} other {# items}}';

  it('按 Intl.PluralRules 选择 one/other', () => {
    expect(formatMessage(ITEMS, {count: 1}, 'en')).toBe('1 item');
    expect(formatMessage(ITEMS, {count: 0}, 'en')).toBe('0 items');
    expect(formatMessage(ITEMS, {count: 2}, 'en')).toBe('2 items');
    expect(formatMessage(ITEMS, {count: 1.5}, 'en')).toBe('1.5 items');
  });

  it('=N 精确选择器优先于 plural 分类', () => {
    const message = '{count, plural, =0 {none} =1 {exactly one} one {# item} other {# items}}';
    expect(formatMessage(message, {count: 0}, 'en')).toBe('none');
    expect(formatMessage(message, {count: 1}, 'en')).toBe('exactly one');
    expect(formatMessage(message, {count: 2}, 'en')).toBe('2 items');
  });

  it('支持 offset:N（# 减去 offset）', () => {
    const message =
      '{count, plural, offset:1 =0 {nobody} =1 {{name}} one {{name} and # other} other {{name} and # others}}';
    expect(formatMessage(message, {count: 0, name: 'A'}, 'en')).toBe('nobody');
    expect(formatMessage(message, {count: 1, name: 'A'}, 'en')).toBe('A');
    expect(formatMessage(message, {count: 3, name: 'A'}, 'en')).toBe('A and 2 others');
  });

  it('支持嵌套 plural（官方 chat.pastedText.label）', () => {
    const message =
      '{lines, plural, =1 {{chars, plural, other {{chars} chars}}} other {{lines} lines, {chars, plural, other {{chars} chars}}}}';
    expect(formatMessage(message, {lines: 1, chars: 2}, 'en')).toBe('2 chars');
    expect(formatMessage(message, {lines: 3, chars: 2}, 'en')).toBe('3 lines, 2 chars');
  });

  it('使用官方真实文案 + # （diffViewer.stats）', () => {
    const message =
      '{added, plural, one {# line added} other {# lines added}}, {removed, plural, one {# line removed} other {# lines removed}}';
    expect(formatMessage(message, {added: 1, removed: 3}, 'en')).toBe(
      '1 line added, 3 lines removed',
    );
  });

  it('非数字 plural 值走 other 且 # 格式化为 NaN（intl-messageformat 语义）', () => {
    expect(formatMessage('{count, plural, one {one} other {other:#}}', {count: 'many'}, 'en')).toBe(
      'other:NaN',
    );
  });

  it('精确选择器按键字符串匹配（=01 与 =1 不是同一个键）', () => {
    const message = '{count, plural, =01 {leading} =1 {one} other {other:#}}';
    expect(formatMessage(message, {count: 1}, 'en')).toBe('one');
    expect(formatMessage(message, {count: '01'}, 'en')).toBe('leading');
  });

  it('重复 selector / 缺少 other / 非整数精确 selector 在编译期报错', () => {
    expect(() => formatMessage('{x, plural, one {a} one {b} other {c}}', {x: 1}, 'en')).toThrow(
      /duplicate selector/,
    );
    expect(() => formatMessage('{x, plural, one {a}}', {x: 1}, 'en')).toThrow(
      /missing required "other"/,
    );
    expect(() => formatMessage('{x, plural, =1.5 {a} other {b}}', {x: 1.5}, 'en')).toThrow(
      /invalid plural selector/,
    );
  });
});

describe('formatMessage — select', () => {
  it('精确选择器 + other 回退', () => {
    const message = '{side, select, old {Original line {line, number}} other {Changed line {line, number}}}';
    expect(formatMessage(message, {side: 'old', line: 12}, 'en')).toBe('Original line 12');
    expect(formatMessage(message, {side: 'new', line: 12}, 'en')).toBe('Changed line 12');
  });

  it('select 分支可引用 {arg}（官方 openMenu 文案）', () => {
    const message = '{hasHeading, select, true {{heading}, } other {}}Open menu';
    expect(formatMessage(message, {hasHeading: 'true', heading: 'File'}, 'en')).toBe('File, Open menu');
    expect(formatMessage(message, {hasHeading: 'false'}, 'en')).toBe('Open menu');
  });

  it('select 分支内的 # 是字面量（不继承外层 plural；intl-messageformat 语义）', () => {
    const message =
      '{count, plural, one {{kind, select, text {# word} other {# item}}} other {{kind, select, text {# words} other {# items}}}}';
    expect(formatMessage(message, {count: 2, kind: 'text'}, 'en')).toBe('# words');
  });

  it('select 内嵌套 plural 仍使用内层 plural 的 #', () => {
    const message =
      '{kind, select, text {{count, plural, one {# word} other {# words}}} other {none}}';
    expect(formatMessage(message, {count: 2, kind: 'text'}, 'en')).toBe('2 words');
  });
});

describe('formatMessage — selectordinal', () => {
  const ORDINAL = '{count, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}';

  it('按 Intl.PluralRules(locale, {type: ordinal}) 选择英文序数分支', () => {
    expect(formatMessage(ORDINAL, {count: 1}, 'en')).toBe('1st');
    expect(formatMessage(ORDINAL, {count: 2}, 'en')).toBe('2nd');
    expect(formatMessage(ORDINAL, {count: 3}, 'en')).toBe('3rd');
    expect(formatMessage(ORDINAL, {count: 4}, 'en')).toBe('4th');
    expect(formatMessage(ORDINAL, {count: 21}, 'en')).toBe('21st');
    expect(formatMessage(ORDINAL, {count: 22}, 'en')).toBe('22nd');
    expect(formatMessage(ORDINAL, {count: 23}, 'en')).toBe('23rd');
  });

  it('支持 =N 精确选择器与 offset（规则与 plural 相同、分类为 ordinal）', () => {
    expect(
      formatMessage('{count, selectordinal, =2 {exact} other {#th}}', {count: 2}, 'en'),
    ).toBe('exact');
    expect(
      formatMessage(
        '{count, selectordinal, offset:1 one {one:#} two {two:#} few {few:#} other {other:#}}',
        {count: 2},
        'en',
      ),
    ).toBe('one:1');
  });

  it('ordinal 分类与 cardinal 分类互不串用', () => {
    expect(
      formatMessage('{count, selectordinal, one {ordinal-one} other {ordinal-other}}', {count: 1}, 'en'),
    ).toBe('ordinal-one');
    expect(
      formatMessage('{count, plural, one {cardinal-one} other {cardinal-other}}', {count: 1}, 'en'),
    ).toBe('cardinal-one');
  });
});

describe('formatMessage — 引号与错误', () => {
  it("'' 转义为一个单引号", () => {
    expect(formatMessage("It''s {name}", {name: 'Ada'}, 'en')).toBe("It's Ada");
  });

  it("'{...}' 内文本原样输出", () => {
    expect(formatMessage("'{literal}'", {}, 'en')).toBe('{literal}');
  });

  it('按 IntlMessageFormat 的标签转义规则处理斜杠命令中的提示占位符', () => {
    expect(formatMessage("/{command} '<prompt>'", {command: 'ask'}, 'en')).toBe('/ask <prompt>');
    expect(formatMessage("'<foo>''s' '>'", {}, 'en')).toBe("<foo>'s >");
  });

  it('只在复数分支内将 # 识别为需要转义的特殊字符', () => {
    expect(formatMessage("'#' {n, plural, other {'#' #}}", {n: 2}, 'en')).toBe("'#' # 2");
  });

  it('不支持的 ICU 类型（date/time）抛错', () => {
    expect(() => formatMessage('{x, date}', {x: 1}, 'en')).toThrow(
      /unsupported ICU format type "date"/,
    );
  });

  it('number skeleton/style 抛错', () => {
    expect(() => formatMessage('{x, number, percent}', {x: 1}, 'en')).toThrow(
      /number skeleton\/style is not supported/,
    );
  });

  it('compileMessage 按模板缓存（同一 message 返回同一 AST）', () => {
    const message = 'Hello {name}';
    expect(compileMessage(message)).toBe(compileMessage(message));
  });
});

describe('formatMessage — 非英语复数分类', () => {
  it('ar-SA 的 zero/one/two/few/many/other 分支按 Intl.PluralRules 选择', () => {
    const message =
      'الرجوع {step, number} {step, plural, zero {صفحات} one {صفحة} two {صفحتان} few {صفحات} many {صفحةً} other {صفحة}}';
    const branches: Record<string, string> = {
      zero: 'صفحات',
      one: 'صفحة',
      two: 'صفحتان',
      few: 'صفحات',
      many: 'صفحةً',
      other: 'صفحة',
    };
    for (const step of [0, 1, 2, 3, 11, 100]) {
      const category = new Intl.PluralRules('ar-SA').select(step);
      expect(formatMessage(message, {step}, 'ar-SA')).toBe(
        `الرجوع ${new Intl.NumberFormat('ar-SA').format(step)} ${branches[category]}`,
      );
    }
  });

  it('ru-RU 的 one/few/many/other 分支按 Intl.PluralRules 选择', () => {
    const message =
      'Назад на {step, number} {step, plural, one {страницу} few {страницы} many {страниц} other {страницы}}';
    const branches: Record<string, string> = {
      one: 'страницу',
      few: 'страницы',
      many: 'страниц',
      other: 'страницы',
    };
    for (const step of [1, 2, 5, 11, 21, 1.5]) {
      const category = new Intl.PluralRules('ru-RU').select(step);
      expect(formatMessage(message, {step}, 'ru-RU')).toBe(
        `Назад на ${new Intl.NumberFormat('ru-RU').format(step)} ${branches[category]}`,
      );
    }
  });
});
