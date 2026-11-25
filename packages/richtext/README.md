# Syntrofic Rich Text

`@syntrofic/richtext` 使用 Lexical 0.52.0。编辑器、只读查看器、格式工具栏和自动链接插件与 Vue Core 主题共用同一套令牌。

```vue
<script setup lang="ts">
import {
  RichTextEditor, RichTextEditorAutoLinkPlugin, RichTextEditorToolbar, markdownToEditorStateJSON,
} from '@syntrofic/richtext';

const initial = markdownToEditorStateJSON('## Notes\n\nStart writing here.');
</script>

<template>
  <RichTextEditor label="Notes" :default-value="initial">
    <template #toolbar><RichTextEditorToolbar /></template>
    <template #plugins><RichTextEditorAutoLinkPlugin /></template>
  </RichTextEditor>
</template>
```

`defaultValue` 在编辑器初始化时读取一次。`onChange` 接收 Lexical 状态和编辑器。模板 ref 暴露 `focus()`、`clear()`、`getEditorState()`、`getMarkdown()`、`getHTML()` 和 `getEditor()`。`RichTextView` 用于显示序列化的 Lexical 文档。

只需要 Markdown 与 Lexical 状态转换时，可从 `@syntrofic/richtext/markdown` 导入。工作区源码随组件加载样式，构建样式入口为 `@syntrofic/richtext/richtext.css`。
