# Markdown 与官方一致性

官方来源为 `@astryxdesign/core@0.7.17/src/Markdown/`。

## 实现覆盖

| 环节 | Vue 实现 |
| --- | --- |
| 解析器 | 官方语法、CommonMark 与 GFM 实际支持范围、canonical AST、兼容节点、源位置、reference definitions、字符引用与 URL 校验均由 `Markdown.parser.ts` 提供 |
| 增量解析 | 官方 settled 前缀缓存，支持 source IDs、插件语法身份、自动链接、数学开关和 reference definitions 失效条件 |
| 插件 | Markdown 运行有序语法与 AST 转换，支持文本转换、soft breaks、frontmatter、源行号、标题链接、semantic fence 与 remark 适配 |
| 扩展节点 | Vue VNode 渲染器，直接调用失败回退，子组件错误由边界捕获，客户端异步组件交给 Vue Suspense |
| 标题链接 | 转换完成后投影标题 ID、文本与链接。内置标题使用独立复制按钮，支持悬停、键盘聚焦、粗指针和 RTL |
| 代码语言 | 默认 CodeBlock 先匹配显式 `codeLanguages`，否则按官方围栏旧语言字段和 diff 层选择语法。自定义 `components.code` 接收兼容语言字符串 |
| 来源行号 | 启用插件后，内置块与列表项使用 `data-source-line` / `data-source-line-end`，自定义块接收 `sourceLines` |
| 复制与翻译 | 默认代码围栏复用 CodeBlock 的本地化复制控件、状态图标和成功或失败播报。任务列表消费同一 i18n Provider。 |

## 偏差与验证

- 自定义渲染器接收 Vue 默认插槽并返回 Vue VNodeChild。异步组件由 Vue Suspense 调度，服务端等待方式随 Vue SSR。
- 嵌套列表复用 List 类型和标记。二、三级标记字形由 Markdown CSS 按嵌套深度覆写。
- 源码中的动态宽度与对齐值通过 CSS 自定义属性注入。
- 本轮按要求暂缓类型检查、测试、DOM、CSS 和视觉比对。
