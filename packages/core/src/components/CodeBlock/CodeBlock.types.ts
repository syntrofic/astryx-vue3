// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CodeBlock/CodeBlock.tsx（CodeBlockProps）

/** @file CodeBlock.types.ts */
import type {Component, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {SyntaxThemeDefinition} from '../../theme/syntax/defineSyntaxTheme';
import type {CodeLanguage} from './grammar';

export interface CodeBlockProps {
  /** Additional class on the code block wrapper. */
  className?: string;

  /** 代码内容（原文）。 */
  code: string;
  /**
   * 语言：内建标识符字符串（如 `rust`），或语言值——来自
   * `@astryxdesign/core/CodeBlock/languages/<path>` 的模块（如 `graphql`），
   * 或用 `createCodeLanguage` 自建。字符串只选择内建 grammar；标签显示字符串，
   * 语言值显示其 `name`、`data-language` 反射其第一个 identifier。
   * @default 'plaintext'
   */
  language?: string | CodeLanguage;
  /** 标题（与语言标签用 " — " 连接，显示在 header）。 */
  title?: string;
  /** 是否显示语言标签。@default true */
  hasLanguageLabel?: boolean;
  /** 是否显示行号 gutter。@default false */
  hasLineNumbers?: boolean;
  /** gutter 起始行号。@default 1 */
  startLineNumber?: number;
  /** 需要高亮的行（1-indexed）。 */
  highlightLines?: number[];
  /** 以 unified diff 形式渲染。@default false */
  isDiff?: boolean;
  /** 是否显示 Copy 按钮。@default true */
  hasCopyButton?: boolean;
  /** 复制成功回调。 */
  onCopy?: () => void;
  /** 复制失败回调。 */
  onCopyError?: (error: unknown) => void;
  /** Copy 之前的自定义控件。 */
  endContent?: VNodeChild | Component;
  /** 是否折行。@default false */
  isWrapped?: boolean;
  /** 代码区最大高度（数字 → px）。 */
  maxHeight?: number | string;
  /** 是否可折叠。@default false */
  isCollapsible?: boolean;
  /** 可折叠的最小行数。@default 10 */
  collapsibleThreshold?: number;
  /** 尺寸。@default 'md' */
  size?: 'sm' | 'md';
  /** 宽度。@default 'fit-content' */
  width?: string;
  /** 容器形态。@default 'card' */
  container?: 'card' | 'section';
  /** @deprecated Use a custom language created with createCodeLanguage. */
  tokenizer?: (code: string, language: string) => {type: string; start: number; end: number}[];
  /** Syntax rendering strategy. Auto uses ranges in supported browsers other than Safari. */
  highlightMode?: 'auto' | 'ranges' | 'spans';
  /** Overrides the inherited syntax colors for this block. */
  syntaxTheme?: SyntaxThemeDefinition;
  /** 自定义内联样式。 */
  xstyle?: XStyle;
}
