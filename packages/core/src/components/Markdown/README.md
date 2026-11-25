# Markdown

官方来源为 `@astryxdesign/core@0.7.17/src/Markdown/`。Markdown 将源文本渲染为 Astryx 块、行内元素与可选插件内容。

```vue
<script setup lang="ts">
import {Markdown, createMarkdownHeadingLinks, markdownSourceLinesPlugin} from '@syntrofic/core/Markdown';

const source = '# 安装\n\n详见 https://example.org/docs';
const plugins = [createMarkdownHeadingLinks(), markdownSourceLinesPlugin];
</script>

<template>
  <Markdown :children="source" :plugins="plugins" autolink="gfm" />
</template>
```

| API | Vue 用法 |
| --- | --- |
| `children` | 字符串 prop，或默认文本插槽 |
| `display`、`density`、`headingLevelStart` | 行内或文档模式、块间距与标题级别投影 |
| `contentWidth`、`contentAlign` | prose 宽度与对齐 |
| `sources`、`citationStyle` | 根据源 ID 渲染引用，按文档内出现顺序编号 |
| `components` | 自定义 Vue 组件。标题、段落、引用块、链接和行内代码通过默认插槽接收内容。安装 source-lines 后，自定义块组件通过 `sourceLines` prop 接收源行号 |
| `components.math` | 提供组件即启用数学解析，接收 `value` 与 `display` |
| `plugins` | 按顺序安装语法、AST 转换和扩展节点渲染器 |
| `inlinePlugins` | 对文本节点运行全局正则，`render` 返回 Vue VNodeChild |
| `autolink="gfm"` | 启用 GFM 自动链接 |
| `codeLanguages` | 通过语言值扩展围栏语法高亮，优先选取列表中的首个匹配 |
| `isStreaming` | 启用平滑揭示、增量解析及新增文本淡入 |
| `onLinkClick` | 接收链接地址与 MouseEvent，返回 `false` 可阻止导航 |

`parseMarkdownAst` 和 `parseInlineAst` 返回 canonical AST，`parseMarkdown` 和 `parseInline` 返回兼容节点。流式调用方可用 `createIncrementalState` 与 `parseMarkdownIncremental` 复用已稳定的片段。安装标题链接插件后，`parseOutlineFromMarkdown` 与 Markdown 使用相同的插件和标题投影。

渲染通过 Vue 节点输出文本与元素。解析器和插件 AST 校验使用官方 URL 规则。自定义渲染器负责自己的输出。
