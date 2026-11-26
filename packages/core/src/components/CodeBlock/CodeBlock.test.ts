// Copyright (c) Meta Platforms, Inc. and affiliates.
// CodeBlock 测试：SSR 结构 / header / viewport 契约 / Copy 行为 / 折行与行号 /
// 内建 grammar tokenize / CodeLanguage 语言值（官方 languages/* + createCodeLanguage）。

import {describe, expect, it, vi, beforeEach} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
// TEMP-WORKAROUND（共享层循环依赖，超出本组件写入范围）：
// 环路 useComponentTranslator → translatingContext → i18n/resolve →
// composables barrel → useKeyboardHint → useComponentTranslator（半初始化）时，
// useKeyboardHint 模块体调 registerEnglishFallback 拿到半初始化的 re-export
// 绑定（undefined）。从本测试先进入 composables barrel 则以安全顺序求值：
// useKeyboardHint → useComponentTranslator → … → barrel（mid-eval，跳过）→
// useComponentTranslator 完成 → useKeyboardHint 模块体正常注册。
// 正规修复（Lead 范围）：resolve.ts 从 ../composables/devWarning 叶模块导入
// warnOnce/__resetDevWarnings，或 useKeyboardHint 直接从 i18n/englishFallback
// 导入 registerEnglishFallback——任一侧断环即可根治。
import '../../composables/useKeyboardHint';
import CodeBlock from './CodeBlock.vue';
import {
  createCodeLanguage,
  isCodeLanguage,
  isCustomCodeLanguage,
  languageKey,
  languageLabel,
  sameCodeLanguage,
} from './grammar';
import {
  tokenize,
  tokenizeAsync,
  tokenizeStreaming,
  type CodeLanguage,
} from './tokenizer';
import {dockerfile} from './languages/dockerfile';
import {graphql} from './languages/graphql';
import {java} from './languages/java';
import {lua} from './languages/lua';
import {objectiveC} from './languages/objective-c';
import {powershell} from './languages/powershell';
import {ruby} from './languages/ruby';
import {thrift} from './languages/thrift';
import {toml} from './languages/toml';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(CodeBlock as Component, props)});
  return renderToString(app);
}

const writeText = vi.fn(async () => {});
beforeEach(() => {
  writeText.mockClear();
  Object.defineProperty(navigator, 'clipboard', {
    value: {writeText},
    configurable: true,
  });
});

describe('CodeBlock', () => {
  it('SSR 渲染 pre + astryx-code-block + data-size/language/container', async () => {
    const html = await render({code: 'hello world', hasCopyButton: false});
    expect(html).toContain('<pre');
    expect(html).toContain('astryx-code-block');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-language="plaintext"');
    expect(html).toContain('data-container="card"');
  });

  it('viewport 契约属性（dir/role/aria-label/data-scroll-*）', async () => {
    const html = await render({code: 'alpha', hasCopyButton: false});
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Code"');
    expect(html).toContain('data-scroll-axis="both"');
    expect(html).toContain('data-scroll-inline-start="true"');
    expect(html).toContain('data-scroll-block-end="true"');
  });

  it('title + language label 组成 header 文案', async () => {
    const html = await render({
      code: 'a',
      language: 'text',
      title: 'demo.txt',
      hasCopyButton: false,
    });
    expect(html).toContain('astryx-code-block-header');
    expect(html).toContain('demo.txt — text');
  });

  it('plaintext 默认无 header', async () => {
    const html = await render({code: 'a', hasCopyButton: false});
    expect(html).not.toContain('astryx-code-block-header');
  });

  it('按行渲染 data-line 与行文本', async () => {
    const html = await render({code: 'one\ntwo', hasCopyButton: false});
    expect(html).toContain('data-line="1"');
    expect(html).toContain('data-line="2"');
    expect(html).toContain('one');
    expect(html).toContain('two');
  });

  it('startLineNumber 影响 data-line', async () => {
    const html = await render({code: 'one\ntwo', startLineNumber: 10, hasCopyButton: false});
    expect(html).toContain('data-line="10"');
    expect(html).toContain('data-line="11"');
  });

  it('width 动态变量：fit-content 带 min/max-width', async () => {
    const html = await render({code: 'a', hasCopyButton: false});
    expect(html).toContain('--astryx-code-block-width:fit-content');
    expect(html).toContain('--astryx-code-block-min-width:min(100%, 400px)');
    expect(html).toContain('--astryx-code-block-max-width:100%');
    const wide = await render({code: 'a', width: '100%', hasCopyButton: false});
    expect(wide).toContain('--astryx-code-block-width:100%');
    expect(wide).not.toContain('--astryx-code-block-min-width');
  });

  it('container=section / size=sm 修饰类', async () => {
    const html = await render({code: 'a', container: 'section', size: 'sm', hasCopyButton: false});
    expect(html).toContain('astryx-code-block--container-section');
    expect(html).toContain('astryx-code-block--size-sm');
  });

  it('Copy 按钮写入剪贴板并切换 label 为 Copied', async () => {
    const onCopy = vi.fn();
    const wrapper = mount(CodeBlock as Component, {props: {code: 'const a = 1;', onCopy}});
    const button = wrapper.find('.astryx-code-block-copy-button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Copy code');
    await button.trigger('click');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(writeText).toHaveBeenCalledWith('const a = 1;');
    expect(onCopy).toHaveBeenCalledTimes(1);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.astryx-code-block-copy-button').attributes('aria-label')).toBe('Copied');
  });

  it('hasCopyButton=false 时不渲染 Copy', () => {
    const wrapper = mount(CodeBlock as Component, {
      props: {code: 'a', hasCopyButton: false},
    });
    expect(wrapper.find('.astryx-code-block-copy-button').exists()).toBe(false);
  });

  it('isWrapped / hasLineNumbers 反射类名', async () => {
    const wrapped = await render({code: 'a', isWrapped: true, hasCopyButton: false});
    expect(wrapped).toContain('astryx-code-block__code--wrapped');
    const numbered = await render({code: 'a', hasLineNumbers: true, hasCopyButton: false});
    expect(numbered).toContain('astryx-code-block__code--numbered');
  });

  it('isDiff 行含 diff marker', async () => {
    const html = await render({code: '+added\n-removed\n context', isDiff: true, hasCopyButton: false});
    expect(html).toContain('astryx-code-block__code--diff');
    expect(html).toContain('astryx-code-block__diff-marker');
  });

  // -------------------------------------------------------------------------
  // 语法高亮（官方 DOM 契约：astryx-token-<type> xds-token-<type> span）
  // -------------------------------------------------------------------------
  it('JavaScript 高亮输出 astryx-token-* span（含官方 xds-token-* 别名）', async () => {
    const html = await render({
      code: 'const answer = 42;\nfunction greet() { return answer; }',
      language: 'javascript',
      hasCopyButton: false,
    });
    expect(html).toContain('class="astryx-token-keyword xds-token-keyword"');
    expect(html).toContain('class="astryx-token-number xds-token-number"');
    expect(html).toContain('class="astryx-token-function xds-token-function"');
    expect(html).toContain('>const</span>');
    expect(html).toContain('>42</span>');
    // 空白/标识符是官方同款裸文本节点，不应被额外 span 包起来
    expect(html).not.toContain('>answer</span>');
  });

  it('plaintext / text / 未知语言按纯文本渲染（无 token span）', async () => {
    for (const language of ['plaintext', 'text', 'klingon']) {
      const html = await render({code: 'const answer = 42;', language, hasCopyButton: false});
      expect(html).not.toContain('astryx-token-');
      expect(html).toContain('const answer = 42;');
    }
  });

  it('内建语言集都能产出 token span（js/ts/tsx/json/bash/python/…）', async () => {
    const samples: Record<string, string> = {
      javascript: 'const x = 1;',
      typescript: 'const x: number = 1;',
      tsx: 'const el = <span>hi</span>;',
      json: '{"a": 1, "b": true}',
      bash: 'echo "$HOME"',
      python: 'def f(x):\n    return x',
      css: '.a { color: red; }',
      html: '<div class="a">hi</div>',
      yaml: 'name: astryx',
      markdown: '# title',
      sql: 'SELECT * FROM users WHERE id = 1;',
      rust: 'fn main() { let x = 1; }',
      cpp: 'int main() { return 0; }',
      go: 'func main() { var x int = 1 }',
      swift: 'let x = 1',
      kotlin: 'val x = 1',
    };
    for (const [language, code] of Object.entries(samples)) {
      const html = await render({code, language, hasCopyButton: false});
      expect(html, `language=${language}`).toContain('astryx-token-');
    }
  });

  it('空行输出官方同款 U+200B 占位', async () => {
    const html = await render({code: 'a\n\nb', language: 'javascript', hasCopyButton: false});
    expect(html).toContain('\u200b');
  });

  it('行号列宽用官方内联 CSS 变量（最大行号位数 × ch）', async () => {
    const html = await render({code: 'a\nb', startLineNumber: 10, hasLineNumbers: true, hasCopyButton: false});
    expect(html).toContain('--_codeblock-gutter-width:2ch');
  });

  it('长代码（>= 2000 字符）SSR 首屏无 token span，挂载后异步补齐（官方 useTokenLines 等价）', async () => {
    const longCode = Array.from({length: 200}, () => 'const value = 42;').join('\n');
    const html = await render({code: longCode, language: 'javascript', hasCopyButton: false});
    expect(html).not.toContain('astryx-token-');

    const wrapper = mount(CodeBlock as Component, {
      props: {code: longCode, language: 'javascript', hasCopyButton: false},
    });
    expect(wrapper.html()).not.toContain('astryx-token-');
    await vi.waitFor(() => {
      expect(wrapper.html()).toContain('astryx-token-keyword');
    });
    wrapper.unmount();
  });

  it('diff：data-diff 行分类 + marker glyph + 基础语言 token', async () => {
    const html = await render({
      code: '@@ -1 +1 @@\n const a = 1;\n-old\n+new',
      language: 'javascript',
      isDiff: true,
      hasCopyButton: false,
    });
    expect(html).toContain('data-diff="header"');
    expect(html).toContain('data-diff="removed"');
    expect(html).toContain('data-diff="added"');
    expect(html).toContain('data-diff-marker');
    expect(html).toContain('astryx-token-keyword');
  });
});

// ---------------------------------------------------------------------------
// tokenizer 公开 API（官方 src/CodeBlock/tokenizer.ts 的等价物）
// ---------------------------------------------------------------------------
describe('tokenize', () => {
  it('逐行 token + 行内相对偏移，defaultType 被省略', () => {
    const lines = tokenize('const a = 1;', 'ts');
    expect(lines).toHaveLength(1);
    const tokens = lines[0] ?? [];
    expect(tokens.map(token => token.type)).toEqual(['keyword', 'operator', 'number', 'punctuation']);
    expect(tokens[0]).toEqual({type: 'keyword', start: 0, end: 5});
  });

  it('plaintext / 未知语言返回空 token 集', () => {
    expect(tokenize('const a = 1;', 'plaintext')).toEqual([]);
    expect(tokenize('const a = 1;', 'not-a-language')).toEqual([]);
  });

  it('多行 token 按行切分（跨行注释只在起始行落 token，与官方一致）', () => {
    const lines = tokenize('/* a\nb */ const x = 1;', 'js');
    expect(lines).toHaveLength(2);
    expect(lines[0]?.map(token => token.type)).toEqual(['comment']);
    expect(lines[1]?.map(token => token.type)).toEqual(['operator', 'keyword', 'operator', 'number', 'punctuation']);
  });

  it('每个内建 grammar 标识符都能 token 化', () => {
    // 每个 grammar 至少一个必然命中 token 的样本（官方的分组别名共享同一 grammar）。
    const samples: Record<string, string> = {
      typescript: 'const x: number = 1;',
      javascript: 'const x = 1;',
      tsx: 'const el = <span>hi</span>;',
      jsx: 'const el = <span>hi</span>;',
      ts: 'const x: number = 1;',
      js: 'const x = 1;',
      json: '{"a": 1, "b": true, "c": null}',
      html: '<div class="a">hi</div>',
      xml: '<a b="c">hi</a>',
      svg: '<svg viewBox="0 0 1 1"></svg>',
      css: '.a { color: red; }',
      scss: '.a { color: red; }',
      less: '.a { color: red; }',
      python: 'def f(x):\n    return True',
      py: 'def f(x):\n    return True',
      bash: 'echo "$HOME"',
      sh: 'echo "$HOME"',
      zsh: 'echo "$HOME"',
      shell: 'echo "$HOME"',
      php: '<?php echo $x; ?>',
      hack: '<?hh function f(): void {}',
      yaml: 'name: astryx',
      yml: 'name: astryx',
      markdown: '# title',
      md: '# title',
      c: '#include <stdio.h>',
      h: 'int f(void);',
      cpp: 'int main() { return 0; }',
      'c++': 'int main() { return 0; }',
      cc: 'int main() { return 0; }',
      cxx: 'int main() { return 0; }',
      hpp: 'class A {};',
      hh: 'class A {};',
      sql: 'SELECT * FROM users WHERE id = 1;',
      rust: 'fn main() { let x = 1; }',
      rs: 'fn main() { let x = 1; }',
      kotlin: 'val x = 1',
      kt: 'val x = 1',
      kts: 'val x = 1',
      swift: 'let x = 1',
      go: 'func main() { var x int = 1 }',
      golang: 'func main() { var x int = 1 }',
    };
    for (const [language, code] of Object.entries(samples)) {
      expect(buildLanguageTokenCount(language, code), language).toBeGreaterThan(0);
    }
  });
});

/** 统计样本文本里的 token 数。 */
function buildLanguageTokenCount(language: string, code: string): number {
  return tokenize(code, language).reduce((total, line) => total + line.length, 0);
}

// ---------------------------------------------------------------------------
// CodeLanguage 语言值 API（官方 CodeBlock/languages/* + createCodeLanguage）
// ---------------------------------------------------------------------------

const GRAPHQL_SAMPLE = [
  '# fetch a user',
  'query GetUser($id: ID!) {',
  '  user(id: $id) {',
  '    name',
  '  }',
  '}',
].join('\n');

/** 官方 9 个语言值模块的元数据（与官方 languages/*.ts 逐字段一致）。 */
const LANGUAGE_METADATA: {
  language: CodeLanguage;
  name: string;
  identifiers: string[];
  fileExtensions: string[];
  fileNames: string[];
}[] = [
  {
    language: graphql,
    name: 'graphql',
    identifiers: ['graphql', 'gql'],
    fileExtensions: ['graphql', 'gql'],
    fileNames: [],
  },
  {language: java, name: 'java', identifiers: ['java'], fileExtensions: ['java'], fileNames: []},
  {language: lua, name: 'lua', identifiers: ['lua'], fileExtensions: ['lua'], fileNames: []},
  {
    language: objectiveC,
    name: 'objective-c',
    identifiers: ['objective-c', 'objc', 'm', 'mm'],
    fileExtensions: ['m', 'mm'],
    fileNames: [],
  },
  {
    language: powershell,
    name: 'powershell',
    identifiers: ['powershell', 'ps1', 'pwsh'],
    fileExtensions: ['ps1', 'psm1', 'psd1'],
    fileNames: [],
  },
  {
    language: ruby,
    name: 'ruby',
    identifiers: ['ruby', 'rb'],
    fileExtensions: ['rb', 'rake', 'gemspec'],
    fileNames: ['Gemfile', 'Rakefile'],
  },
  {language: thrift, name: 'thrift', identifiers: ['thrift'], fileExtensions: ['thrift'], fileNames: []},
  {language: toml, name: 'toml', identifiers: ['toml'], fileExtensions: ['toml'], fileNames: []},
  {
    language: dockerfile,
    name: 'dockerfile',
    identifiers: ['dockerfile', 'docker'],
    fileExtensions: ['dockerfile'],
    fileNames: ['Dockerfile', 'Containerfile'],
  },
];

/** 每种语言值一个必然命中 token 的样本 + 该样本产出的 token 类型集合。 */
const LANGUAGE_TOKEN_SAMPLES: {
  language: CodeLanguage;
  name: string;
  code: string;
  types: string[];
}[] = [
  {
    language: graphql,
    name: 'graphql',
    code: GRAPHQL_SAMPLE,
    types: ['comment', 'function', 'keyword', 'operator', 'punctuation', 'type'],
  },
  {
    language: java,
    name: 'java',
    code: [
      'package demo;',
      '@Deprecated',
      'public final class Greeter {',
      '  private final String name = "world";',
      '  public String greet() { return "hello " + name; }',
      '}',
    ].join('\n'),
    types: ['constant', 'function', 'keyword', 'operator', 'punctuation', 'string', 'type'],
  },
  {
    language: lua,
    name: 'lua',
    code: [
      '-- say hello',
      'local function greet(name)',
      '  return "hello " .. name',
      'end',
      'local doc = [[long string]]',
    ].join('\n'),
    types: ['comment', 'function', 'keyword', 'operator', 'punctuation', 'string'],
  },
  {
    language: objectiveC,
    name: 'objective-c',
    code: [
      '#import <Foundation/Foundation.h>',
      '@interface Greeter : NSObject',
      '@property NSString *name;',
      '@end',
      'NSString *value = @"hello";',
    ].join('\n'),
    types: ['keyword', 'operator', 'punctuation', 'string', 'type'],
  },
  {
    language: powershell,
    name: 'powershell',
    code: [
      '<# greet the reader #>',
      'function Get-Greeting {',
      '  param($Name)',
      '  Write-Host "hello $Name"',
      '}',
    ].join('\n'),
    types: ['comment', 'function', 'keyword', 'punctuation', 'string'],
  },
  {
    language: ruby,
    name: 'ruby',
    code: [
      '# greet the reader',
      'class Greeter < Base',
      '  def greet(name)',
      '    @name = name',
      '  end',
      'end',
    ].join('\n'),
    types: ['comment', 'function', 'keyword', 'operator', 'punctuation', 'type'],
  },
  {
    language: thrift,
    name: 'thrift',
    code: [
      '# user service',
      'namespace java com.example',
      'struct User {',
      '  1: required string name',
      '  2: optional i32 age',
      '}',
      '// done',
    ].join('\n'),
    types: ['comment', 'keyword', 'number', 'operator', 'punctuation', 'type'],
  },
  {
    language: toml,
    name: 'toml',
    code: ['# config', '[package]', 'name = "astryx"', 'version = 1', 'tags = ["vue", "ui"]'].join('\n'),
    types: ['comment', 'number', 'operator', 'property', 'punctuation', 'string', 'tag'],
  },
  {
    language: dockerfile,
    name: 'dockerfile',
    code: ['# build stage', 'FROM node:20 AS build', 'WORKDIR /app', 'RUN npm ci', 'ENV MODE=prod', 'COPY . .'].join('\n'),
    types: ['comment', 'keyword', 'number', 'operator'],
  },
];

/** 自定义语言：tokenize 返回绝对偏移的 flat token（官方 createCodeLanguage 形状）。 */
const zigLanguage = createCodeLanguage({
  name: 'Zig',
  identifiers: ['zig', 'zon'],
  fileExtensions: ['zig'],
  fileNames: [],
  tokenize: code => {
    const tokens: {type: string; start: number; end: number}[] = [];
    for (const match of code.matchAll(/\b(const|fn|pub)\b/g)) {
      const text = match[0] ?? '';
      tokens.push({type: 'keyword', start: match.index, end: match.index + text.length});
    }
    for (const match of code.matchAll(/\b\d+\b/g)) {
      const text = match[0] ?? '';
      tokens.push({type: 'number', start: match.index, end: match.index + text.length});
    }
    // 自定义 tokenize 与官方一样返回按 start 升序的 flat token；flatTokensToLines
    // 依赖这个顺序切行。
    return tokens.sort((a, b) => a.start - b.start);
  },
});

function sortedUniqueTypes(language: CodeLanguage, code: string): string[] {
  const types = new Set<string>();
  for (const line of tokenize(code, language)) {
    for (const token of line) types.add(token.type);
  }
  return [...types].sort();
}

describe('CodeLanguage 语言值', () => {
  it('官方 9 个语言值：元数据与官方 languages/*.ts 一致', () => {
    expect(LANGUAGE_METADATA).toHaveLength(9);
    for (const entry of LANGUAGE_METADATA) {
      expect(isCodeLanguage(entry.language), entry.name).toBe(true);
      expect(isCustomCodeLanguage(entry.language), entry.name).toBe(false);
      expect(languageLabel(entry.language), entry.name).toBe(entry.name);
      expect(languageKey(entry.language), entry.name).toBe(entry.identifiers[0]);
      expect([...entry.language.identifiers], entry.name).toEqual(entry.identifiers);
      expect([...entry.language.fileExtensions], entry.name).toEqual(entry.fileExtensions);
      expect([...entry.language.fileNames], entry.name).toEqual(entry.fileNames);
    }
  });

  it('官方 9 个语言值：各自 grammar 能 token 化，token 类型集合与官方规则一致', () => {
    for (const sample of LANGUAGE_TOKEN_SAMPLES) {
      const lines = tokenize(sample.code, sample.language);
      expect(lines.length, sample.name).toBe(sample.code.split('\n').length);
      const tokenCount = lines.reduce((total, line) => total + line.length, 0);
      expect(tokenCount, sample.name).toBeGreaterThan(0);
      expect(sortedUniqueTypes(sample.language, sample.code), sample.name).toEqual(sample.types);
      // 行内相对偏移：0 <= start < end <= 行长度
      lines.forEach((line, index) => {
        for (const token of line) {
          expect(token.start, `${sample.name} line ${index}`).toBeGreaterThanOrEqual(0);
          expect(token.start, `${sample.name} line ${index}`).toBeLessThan(token.end);
          expect(token.end, `${sample.name} line ${index}`).toBeLessThanOrEqual(
            (sample.code.split('\n')[index] ?? '').length,
          );
        }
      });
    }
  });

  it('字符串标识符只选择内建 grammar，不按语言值的 identifiers 解析（FR12）', () => {
    expect(tokenize('query { user }', 'graphql')).toEqual([]);
    expect(tokenize('class A {}', 'java')).toEqual([]);
    expect(tokenize('#import <Foundation/Foundation.h>', 'objective-c')).toEqual([]);
    expect(tokenize('[package]\nname = "astryx"', 'toml')).toEqual([]);
    expect(tokenize('FROM node:20', 'dockerfile')).toEqual([]);
    // 同名语言值才命中 grammar
    expect(tokenize('query { user }', graphql).flat().length).toBeGreaterThan(0);
    // 内建字符串标识符不受影响
    expect(buildLanguageTokenCount('typescript', 'const x: number = 1;')).toBeGreaterThan(0);
  });

  it('createCodeLanguage：自定义 tokenize 同步返回 flat→per-line token', () => {
    expect(isCodeLanguage(zigLanguage)).toBe(true);
    expect(isCustomCodeLanguage(zigLanguage)).toBe(true);
    expect(isCustomCodeLanguage('typescript')).toBe(false);
    expect(languageLabel(zigLanguage)).toBe('Zig');
    expect(languageKey(zigLanguage)).toBe('zig');
    expect([...zigLanguage.identifiers]).toEqual(['zig', 'zon']);

    const lines = tokenize('const a = 42;\nfn main() { pub x = 1; }', zigLanguage);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toEqual([
      {type: 'keyword', start: 0, end: 5},
      {type: 'number', start: 10, end: 12},
    ]);
    expect(lines[1]?.map(token => token.type)).toEqual(['keyword', 'keyword', 'number']);
  });

  it('sameCodeLanguage：painting 相同的自定义语言视为同一值', () => {
    const sharedTokenize = (code: string, _language: string) =>
      code ? [{type: 'keyword', start: 0, end: Math.min(2, code.length)}] : [];
    const first = createCodeLanguage({name: 'Zig', identifiers: ['zig'], tokenize: sharedTokenize});
    const second = createCodeLanguage({name: 'Zig', identifiers: ['zig'], tokenize: sharedTokenize});
    const other = createCodeLanguage({name: 'Zig', identifiers: ['zig'], tokenize: () => []});
    expect(sameCodeLanguage(first, second)).toBe(true);
    expect(sameCodeLanguage(first, other)).toBe(false);
    expect(sameCodeLanguage(first, 'zig')).toBe(false);
    expect(sameCodeLanguage('ts', 'ts')).toBe(true);
    expect(sameCodeLanguage(graphql, graphql)).toBe(true);
    expect(sameCodeLanguage(graphql, java)).toBe(false);
  });

  it('tokenizeAsync / tokenizeStreaming 对自定义语言一次同步产出', async () => {
    const longCode = Array.from({length: 300}, (_, i) => `const value${i} = ${i};`).join('\n');
    const asyncLines = await tokenizeAsync(longCode, zigLanguage);
    expect(asyncLines).toHaveLength(300);
    expect(asyncLines[0]?.[0]?.type).toBe('keyword');

    const batches: {startLine: number; lineCount: number}[] = [];
    await tokenizeStreaming(longCode, zigLanguage, (lines, startLine) => {
      batches.push({startLine, lineCount: lines.length});
    });
    expect(batches).toEqual([{startLine: 0, lineCount: 300}]);
  });
});

describe('CodeBlock language 语言值', () => {
  it('header 显示 name、data-language 反射首个 identifier、token span 生效', async () => {
    const html = await render({
      code: 'pub fn main() void { const x = 42; }',
      language: zigLanguage,
      hasCopyButton: false,
    });
    expect(html).toContain('data-language="zig"');
    expect(html).not.toContain('data-language="Zig"');
    expect(html).toContain('Zig');
    expect(html).toContain('aria-label="Zig"');
    expect(html).toContain('astryx-token-keyword');
    expect(html).toContain('astryx-token-number');
  });

  it('官方 graphql 语言值高亮；同名字符串标识符不触发高亮', async () => {
    const valueHtml = await render({code: GRAPHQL_SAMPLE, language: graphql, hasCopyButton: false});
    expect(valueHtml).toContain('data-language="graphql"');
    expect(valueHtml).toContain('astryx-token-keyword');
    expect(valueHtml).toContain('astryx-token-comment');

    const stringHtml = await render({code: GRAPHQL_SAMPLE, language: 'graphql', hasCopyButton: false});
    expect(stringHtml).toContain('data-language="graphql"');
    expect(stringHtml).not.toContain('astryx-token-');
  });

  it('diff + 语言值：label 读 `<name> diff`，基础语言 token 保留', async () => {
    const html = await render({
      code: '@@ -1 +1 @@\n-query a { x }\n+query b { y }',
      language: graphql,
      isDiff: true,
      hasCopyButton: false,
    });
    expect(html).toContain('graphql diff');
    expect(html).toContain('astryx-token-keyword');
    expect(html).toContain('data-diff="added"');
  });

  it('自定义语言长代码任意长度同步出 token（官方 FR13，无异步首帧空白）', async () => {
    const longCode = Array.from({length: 300}, (_, i) => `pub fn f${i}() void { const x = ${i}; }`).join('\n');
    const html = await render({code: longCode, language: zigLanguage, hasCopyButton: false});
    expect(html).toContain('astryx-token-keyword');
    expect(html).toContain('astryx-token-number');
  });
});

// ---------------------------------------------------------------------------
// 导出面（与官方 `CodeBlock/index.ts` 对照）
// ---------------------------------------------------------------------------
describe('CodeBlock/index.ts 导出面', () => {
  it('公开值/类型与官方 index.ts 对齐（highlight API 仍 TEMP-PENDING）', async () => {
    const entry = await import('./index');
    // 组件 + 官方从 ../Code re-export 的公开值
    expect(entry.CodeBlock).toBeTruthy();
    expect(entry.Code).toBeTruthy();
    // CodeLanguage 值 API
    expect(typeof entry.createCodeLanguage).toBe('function');
    const custom = entry.createCodeLanguage({
      name: 'demo',
      identifiers: ['demo'],
      tokenize: () => [],
    });
    expect(entry.tokenize('const a = 1;', custom)).toEqual([[]]);
    // tokenizer 公开 API
    expect(typeof entry.tokenizeAsync).toBe('function');
    expect(typeof entry.tokenizeStreaming).toBe('function');
    expect(typeof entry.flatTokensToLines).toBe('function');
    expect(entry.SYNC_TOKENIZE_THRESHOLD).toBe(2000);
    // 9 个官方语言值不进入 index（官方 index 同样不导出），只走 languages/* 子路径
    expect('graphql' in entry).toBe(false);
  });
});
