# Token 一致性报告

- 官方来源：`src/Token/Token.tsx`（631 行）、`TokenLink.tsx`（154 行）、`TokenNamingContext.ts` + `Token.doc.mjs`
- Vue 实现：`packages/core/src/components/Token/`
- 历史主分支的 DOM、样式和行为结果已记录。可移除链接和委托点击待浏览器复验。
- 覆盖：fixtures 30 条（默认、尺寸×3、全部 11 色、icon、description、endContent、label-hidden、href、href+disabled、disabled、class）
- 已登记偏差：
  - `content` 值 ⚠️（remove 按钮 `::after` 的 `content: ""` 引号归一化差异）。
- 共享 LinkProvider、点击委托、文本方向和翻译均已接入。链接和删除按钮并列，禁用动作可聚焦并阻止激活。`TokenColor` 从 `TokenColorMap` 派生。
- 待浏览器复验普通点击、修饰键、中键、触摸，以及弹层触发器和禁用按钮的焦点。
