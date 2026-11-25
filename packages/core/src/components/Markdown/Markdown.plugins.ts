// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/plugins/index.ts（62 行）。
// 对应官方子路径 `@astryxdesign/core/Markdown/plugins` 的公开面：11 个运行时值 +
// 29 个类型（共 40 个符号）。实现分散在同目录 `Markdown.plugin*.ts`，均逐字移植
// 官方对应文件；本文件只做公开 barrel（与官方 index.ts 一一对应）。

/**
 * @file Markdown.plugins.ts
 * @input Markdown 插件协议、工厂与各 first-party 辅助模块
 * @output 官方 `Markdown/plugins` 子路径公开导出集合
 * @position Markdown 插件子系统公开入口（由 `components/Markdown/index.ts` 再导出）。
 */

export {
  createMarkdownPlugin,
  getMarkdownPluginCapabilities,
  isMarkdownExtensionNode,
} from './Markdown.pluginProtocol';
export {createMarkdownTextTransform} from './Markdown.pluginTextTransform';
export type {
  MarkdownTextTransformContext,
  MarkdownTextTransformOptions,
} from './Markdown.pluginTextTransform';
export {createMarkdownFenceTransform} from './Markdown.pluginSemanticFence';
export type {
  MarkdownFenceContext,
  MarkdownFenceNode,
  MarkdownFenceTransformOptions,
} from './Markdown.pluginSemanticFence';
export {
  createMarkdownSourceDecoration,
  getMarkdownSourceDecorations,
} from './Markdown.pluginSourceDecoration';
export type {
  MarkdownSourceDecoration,
  MarkdownSourceDecorationOptions,
  MarkdownSourceDecorationRange,
} from './Markdown.pluginSourceDecoration';
export {createMarkdownFrontmatter} from './Markdown.pluginFrontmatter';
export {markdownSoftBreaksPlugin} from './Markdown.pluginSoftBreaks';
export {markdownSourceLinesPlugin} from './Markdown.pluginSourceLines';
export {createMarkdownHeadingLinks} from './Markdown.pluginHeadingLinks';
export type {MarkdownHeadingLinksOptions} from './Markdown.pluginHeadingLinks';
export type {
  MarkdownFrontmatter,
  MarkdownFrontmatterOptions,
  MarkdownFrontmatterParseResult,
} from './Markdown.pluginFrontmatter';
export type {
  MarkdownPluginCapabilities,
  MarkdownPluginData,
  MarkdownExtensionNode,
  MarkdownTokenizerInput,
  MarkdownTokenizeResult,
  MarkdownSyntaxContribution,
  MarkdownSyntaxCapability,
  MarkdownTransformContext,
  MarkdownTransform,
  MarkdownExtensionRenderer,
  MarkdownExtensionRenderers,
  MarkdownSyntaxPluginDefinition,
  MarkdownTransformPluginDefinition,
  MarkdownPluginDefinition,
  MarkdownPluginEntry,
  MarkdownNodeOf,
  MarkdownExtensionsOf,
} from './Markdown.pluginProtocol';
