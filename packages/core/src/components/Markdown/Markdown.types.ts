// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/Markdown.tsx 的 props/类型（L150-L382）
// + src/Markdown/index.ts 的类型导出集合（已实现子集）。

/**
 * @file Markdown.types.ts
 * @input —
 * @output MarkdownProps / MarkdownComponents / MarkdownSource / MarkdownInlinePlugin /
 *   MarkdownSourceLines（+ 从 AST / parser 重导出的公开类型）
 * @position Markdown 目录的公共类型唯一来源。
 *
 * Vue 映射（与 docs/02 §4 一致）：
 * - 官方 `children: string` → 默认插槽（文本）或 `children` prop（字符串，parity/fixtures 用）；
 * - 官方 `components: {heading: React.ComponentType}` → Vue `Component | string`，
 *   内容以默认插槽传入、其余参数以 props 传入（详见 README 的映射表）；
 * - 官方 `inlinePlugins[].render` 返回 ReactNode → Vue 允许返回 VNode/字符串；
 */

import type {Component, CSSProperties, VNodeChild} from 'vue';
import type {XStyle} from '../../utils';
import type {CitationSource} from '../Citation';
import type {TextDisplay} from '../Text';
import type {CodeLanguage} from '../CodeBlock';
import type {MarkdownPluginEntry} from './Markdown.pluginProtocol';

/** 引用来源（官方 `MarkdownSource = CitationSource`）。 */
export type MarkdownSource = CitationSource;

/**
 * 块元素的 1-based、闭区间源行号（官方 `MarkdownSourceLines`）。
 * 安装 `markdownSourceLinesPlugin` 时出现。
 */
export interface MarkdownSourceLines {
  readonly start: number;
  readonly end: number;
}

/**
 * 自定义渲染器集合（官方 `MarkdownComponents`）。
 *
 * Vue 版把官方「React 组件 + props」映射为「Vue 组件 + props + 默认插槽」：
 * - heading：props `{level, id?}`，children → 默认插槽；
 * - paragraph / blockquote：children → 默认插槽；
 * - code：props `{code, language?}`；
 * - inlineCode：children（代码文本）→ 默认插槽；
 * - link：props `{href}`，children → 默认插槽；
 * - image：props `{src, alt}`；
 * - hr：无 props；
 * - citation：props `{source, number, variant}`；
 * - math：props `{value, display}`。
 */
export interface MarkdownComponents {
  /** 渲染未被语义围栏插件认领的围栏代码块。 */
  code?: Component | string;
  inlineCode?: Component | string;
  /** 提供后开启 `$…$` / `$$…$$` 解析。 */
  math?: Component | string;
  citation?: Component | string;
  link?: Component | string;
  heading?: Component | string;
  paragraph?: Component | string;
  image?: Component | string;
  blockquote?: Component | string;
  hr?: Component | string;
}

/**
 * 官方 `MarkdownInlinePlugin`：把已解析文本节点里的正则匹配变成自定义行内元素。
 */
export interface MarkdownInlinePlugin {
  /** 带 global flag 的正则；只匹配文本节点。 */
  pattern: RegExp;
  /** 可选：命中后修正匹配边界；返回结束下标或 false 拒绝该匹配。 */
  getEndIndex?: (text: string, match: RegExpMatchArray) => number | false;
  /** 把匹配渲染成自定义行内内容。 */
  render: (match: RegExpMatchArray, key: string) => VNodeChild;
}

/** Markdown 组件的 props（官方 `MarkdownProps` 的 Vue 映射）。 */
export interface MarkdownProps<
  Plugins extends ReadonlyArray<MarkdownPluginEntry> = readonly [],
> {
  /**
   * Markdown 源字符串。也可用默认插槽（文本）替代。
   * 官方为必填：两者都为空时开发环境会告警。
   */
  children?: string;
  /**
   * 显示类型。块级默认 `'block'`；`'inline'` 用于嵌入正文的行内 Markdown。
   * @default 'block'
   */
  display?: TextDisplay;
  /**
   * 块级元素之间的间距。
   * @default 'default'
   */
  density?: 'default' | 'compact';
  /**
   * Markdown `#` 映射到的 HTML 标题级别；超过 h6 的层级被钳制到 h6。
   * @default 1
   */
  headingLevelStart?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * 流式模式（官方：增量解析 + 新增文本淡入）。
   *
   * 已实现：文本先经 `useStreamingText` 平滑成逐字揭示；解析走 settled 前缀
   * 增量缓存（未变前缀复用已解析块，尾部先 `trimStreamingArtifacts`）；
   * 新增文本片段包 `<span class="astryx-markdown__streaming-fade-in">` 并做
   * 官方 `streamingStyles.fadeIn` 过渡；`isStreaming=false` 时输出与静态渲染一致。
   * SSR 首帧与官方一致返回空文档（随后在客户端逐字揭示）。
   * @default false
   */
  isStreaming?: boolean;
  /** 默认链接的点击回调；返回 `false` 阻止默认导航。 */
  onLinkClick?: (href: string, event: MouseEvent) => void | false;
  /**
   * 按 ID 索引的引用来源。提供后，Markdown 中命中 key 的 `[id]` / `【id】`
   * 渲染为 citation chip。
   */
  sources?: Record<string, MarkdownSource>;
  /**
   * citation 的行内展示形态。
   * - `'label'`（默认）：带来源标题的 chip
   * - `'number'`：紧凑编号
   * @default 'label'
   */
  citationStyle?: 'label' | 'number';
  /**
   * prose 内容（段落/标题/列表/引用）的最大宽度；表格与代码块不受约束。
   * 数字按 px，字符串原样。
   * @default 680
   */
  contentWidth?: number | string;
  /**
   * contentWidth 小于容器时 prose 在容器内的对齐。
   * @default 'start'
   */
  contentAlign?: 'start' | 'center';
  /** 自定义渲染器（见 `MarkdownComponents`）。 */
  components?: Partial<MarkdownComponents>;
  /** 按顺序运行的 Markdown 插件。 */
  plugins?: Plugins;
  /** 行内文本匹配插件。 */
  inlinePlugins?: MarkdownInlinePlugin[];
  /** GFM 自动链接开关。 */
  autolink?: 'gfm';
  /** 按优先顺序匹配围栏语言标识符的 CodeBlock 语言值列表。 */
  codeLanguages?: ReadonlyArray<CodeLanguage>;
  /** 普通 CSS 属性对象/数组，合并进根元素内联样式（ADR-5）。 */
  xstyle?: XStyle;
  /** `className` 迁移别名。 */
  className?: string;
  /** 根元素内联样式（官方 `style: CSSProperties`）。 */
  style?: CSSProperties;
}
