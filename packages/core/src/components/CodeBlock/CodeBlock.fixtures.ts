// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file CodeBlock.fixtures.ts
 * @output parity:dom 输入（官方 CodeBlock vs Vue CodeBlock，同一份 props）
 * @position 覆盖 title / language label / container / size / width / isWrapped /
 *   hasLanguageLabel 分支 + **语法高亮**（js/ts/tsx/json/bash/python）+ 空行占位
 *   + 行号 + diff（基础语言 token 与 glyph 列）+ **CodeLanguage 语言值**
 *   （官方 9 个 `CodeBlock/languages/*` 模块 + `createCodeLanguage` 自定义语言）。
 *   fixtures 一律 `hasCopyButton: false`：Copy 按钮内部是 IconButton（已单独
 *   parity 验证），避免与本组件的结构比较耦合；Copy 行为由单测覆盖。
 *
 * 关于 fixtures 的「可 JSON 序列化」约定：`language` 的 `CodeLanguage` 语言值
 * 是模块级 API 对象（官方用法就是把这个对象直接传给 `language`），无法用
 * 字符串表达；parity:dom 两侧在**同一进程内**共享同一个模块对象（vite
 * ssrLoadModule 只加载一次），不做 JSON 传递，因此这里直接引用语言值模块。
 * 除 `language` 外所有 props 仍是纯 JSON 值，没有 xstyle / 函数 / DOM 节点。
 */

import {createCodeLanguage} from './grammar';
import {dockerfile} from './languages/dockerfile';
import {graphql} from './languages/graphql';
import {java} from './languages/java';
import {lua} from './languages/lua';
import {objectiveC} from './languages/objective-c';
import {powershell} from './languages/powershell';
import {ruby} from './languages/ruby';
import {thrift} from './languages/thrift';
import {toml} from './languages/toml';

export interface CodeBlockFixture {
  name: string;
  props: Record<string, unknown>;
}

const JS_SNIPPET = [
  '// greet the reader',
  'const answer = 42;',
  'function greet(name) {',
  '  return `hello ${name}`;',
  '}',
  'if (answer === 42) console.log(greet("world"));',
].join('\n');

const TS_SNIPPET = [
  'interface User {',
  '  readonly id: number;',
  '  name?: string;',
  '}',
  'export function loadUser(id: number): Promise<User | null> {',
  '  return fetch(`/api/users/${id}`).then(res => res.json());',
  '}',
].join('\n');

const TSX_SNIPPET = [
  'export function Badge({label}: {label: string}) {',
  '  return <span className="badge" data-size="sm">{label}</span>;',
  '}',
].join('\n');

const JSON_SNIPPET = ['{', '  "name": "astryx",', '  "version": 7,', '  "private": null,', '  "tags": ["vue", "ui"]', '}'].join('\n');

const BASH_SNIPPET = [
  '#!/usr/bin/env bash',
  '# install and run',
  'set -euo pipefail',
  'for file in src/*.ts; do',
  '  echo "checking ${file}"',
  'done',
].join('\n');

const PYTHON_SNIPPET = [
  'import os',
  '',
  'class Greeter:',
  '    """Say hello."""',
  '    def greet(self, name: str) -> str:',
  '        return f"hello {name}"',
].join('\n');

const DIFF_SNIPPET = [
  '--- a/src/greet.ts',
  '+++ b/src/greet.ts',
  '@@ -1,4 +1,4 @@',
  ' const answer = 42;',
  '-const greeting = "hi";',
  '+const greeting = "hello";',
  ' console.log(greeting, answer);',
].join('\n');

// ---- 官方 CodeBlock/languages/* 语言值样本 ----
const GRAPHQL_SNIPPET = [
  '# fetch a user',
  'query GetUser($id: ID!) {',
  '  user(id: $id) {',
  '    name',
  '  }',
  '}',
].join('\n');

const JAVA_SNIPPET = [
  'package demo;',
  '@Deprecated',
  'public final class Greeter {',
  '  private final String name = "world";',
  '  public String greet() { return "hello " + name; }',
  '}',
].join('\n');

const LUA_SNIPPET = [
  '-- say hello',
  'local function greet(name)',
  '  return "hello " .. name',
  'end',
  'local doc = [[long string]]',
].join('\n');

const OBJECTIVE_C_SNIPPET = [
  '#import <Foundation/Foundation.h>',
  '@interface Greeter : NSObject',
  '@property NSString *name;',
  '@end',
  'NSString *value = @"hello";',
].join('\n');

const POWERSHELL_SNIPPET = [
  '<# greet the reader #>',
  'function Get-Greeting {',
  '  param($Name)',
  '  Write-Host "hello $Name"',
  '}',
].join('\n');

const RUBY_SNIPPET = [
  '# greet the reader',
  'class Greeter < Base',
  '  def greet(name)',
  '    @name = name',
  '  end',
  'end',
].join('\n');

const THRIFT_SNIPPET = [
  '# user service',
  'namespace java com.example',
  'struct User {',
  '  1: required string name',
  '  2: optional i32 age',
  '}',
  '// done',
].join('\n');

const TOML_SNIPPET = [
  '# config',
  '[package]',
  'name = "astryx"',
  'version = 1',
  'tags = ["vue", "ui"]',
].join('\n');

const DOCKERFILE_SNIPPET = [
  '# build stage',
  'FROM node:20 AS build',
  'WORKDIR /app',
  'RUN npm ci',
  'ENV MODE=prod',
  'COPY . .',
].join('\n');

/** 自定义语言：`name` 与第一个 identifier 不同，覆盖 languageLabel / languageKey 分歧。 */
export const zigLanguage = createCodeLanguage({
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

const ZIG_SNIPPET = ['pub fn main() void {', '  const answer = 42;', '}'].join('\n');

export const fixtures: readonly CodeBlockFixture[] = [
  {
    name: 'plaintext-default',
    props: {code: 'hello world', hasCopyButton: false},
  },
  {
    name: 'multiline',
    props: {code: 'line one\nline two\nline three', hasCopyButton: false},
  },
  {
    name: 'language-text',
    props: {code: 'hello world', language: 'text', hasCopyButton: false},
  },
  {
    name: 'title-with-language',
    props: {code: 'alpha\nbeta', language: 'text', title: 'demo.txt', hasCopyButton: false},
  },
  {
    name: 'title-plaintext',
    props: {code: 'alpha', title: 'Note', hasCopyButton: false},
  },
  {
    name: 'no-language-label',
    props: {code: 'alpha', language: 'text', hasLanguageLabel: false, hasCopyButton: false},
  },
  {
    name: 'container-section',
    props: {code: 'alpha', container: 'section', hasCopyButton: false},
  },
  {
    name: 'size-sm',
    props: {code: 'alpha', size: 'sm', hasCopyButton: false},
  },
  {
    name: 'width-100',
    props: {code: 'alpha', width: '100%', hasCopyButton: false},
  },
  {
    name: 'is-wrapped',
    props: {code: 'a very long line that wraps', isWrapped: true, hasCopyButton: false},
  },
  {
    name: 'caller-class',
    props: {code: 'alpha', className: 'caller-class', hasCopyButton: false},
  },
  // ---- 语法高亮（astryx-token-* span）----
  {
    name: 'javascript-highlight',
    props: {code: JS_SNIPPET, language: 'javascript', hasCopyButton: false},
  },
  {
    name: 'typescript-highlight',
    props: {code: TS_SNIPPET, language: 'typescript', title: 'user.ts', hasCopyButton: false},
  },
  {
    name: 'tsx-highlight',
    props: {code: TSX_SNIPPET, language: 'tsx', hasCopyButton: false},
  },
  {
    name: 'json-highlight',
    props: {code: JSON_SNIPPET, language: 'json', hasCopyButton: false},
  },
  {
    name: 'bash-highlight',
    props: {code: BASH_SNIPPET, language: 'bash', hasCopyButton: false},
  },
  {
    name: 'python-highlight',
    props: {code: PYTHON_SNIPPET, language: 'python', hasCopyButton: false},
  },
  {
    name: 'javascript-line-numbers',
    props: {code: JS_SNIPPET, language: 'javascript', hasLineNumbers: true, startLineNumber: 10, hasCopyButton: false},
  },
  {
    name: 'empty-line-placeholder',
    props: {code: 'const a = 1;\n\nconst b = 2;', language: 'javascript', hasCopyButton: false},
  },
  {
    name: 'diff-javascript-highlight',
    props: {code: DIFF_SNIPPET, language: 'javascript', isDiff: true, hasCopyButton: false},
  },
  {
    name: 'diff-plaintext',
    props: {code: DIFF_SNIPPET, isDiff: true, hasCopyButton: false},
  },
  // ---- CodeLanguage 语言值（官方 CodeBlock/languages/* 模块）----
  {
    name: 'language-value-graphql',
    props: {code: GRAPHQL_SNIPPET, language: graphql, hasCopyButton: false},
  },
  {
    name: 'language-value-java',
    props: {code: JAVA_SNIPPET, language: java, title: 'Greeter.java', hasCopyButton: false},
  },
  {
    name: 'language-value-lua',
    props: {code: LUA_SNIPPET, language: lua, hasCopyButton: false},
  },
  {
    name: 'language-value-objective-c',
    props: {code: OBJECTIVE_C_SNIPPET, language: objectiveC, hasCopyButton: false},
  },
  {
    name: 'language-value-powershell',
    props: {code: POWERSHELL_SNIPPET, language: powershell, hasCopyButton: false},
  },
  {
    name: 'language-value-ruby',
    props: {code: RUBY_SNIPPET, language: ruby, hasCopyButton: false},
  },
  {
    name: 'language-value-thrift',
    props: {code: THRIFT_SNIPPET, language: thrift, hasCopyButton: false},
  },
  {
    name: 'language-value-toml',
    props: {code: TOML_SNIPPET, language: toml, hasCopyButton: false},
  },
  {
    name: 'language-value-dockerfile',
    props: {code: DOCKERFILE_SNIPPET, language: dockerfile, title: 'Dockerfile', hasCopyButton: false},
  },
  {
    name: 'language-value-diff-graphql',
    props: {code: GRAPHQL_SNIPPET, language: graphql, isDiff: true, hasCopyButton: false},
  },
  // ---- createCodeLanguage 自定义语言（name 与第一个 identifier 不同）----
  {
    name: 'custom-language-zig',
    props: {code: ZIG_SNIPPET, language: zigLanguage, hasCopyButton: false},
  },
];
