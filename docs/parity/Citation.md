# Citation 一致性报告

- 官方来源：`src/Citation/Citation.tsx`（305 行）+ `Citation.doc.mjs`
- Vue 实现：`packages/core/src/components/Citation/`
- 0.7.23 对照通过 9 个 SSR 用例和 10 组样式声明。标签高度至少容纳一行，编号的行高补偿上限为 `1.5em`。Chromium 中以 16px 字号和 52px 行高验证，两种高度分别为 52px 和 24px。
- 覆盖：fixtures 9 条（label/number × 有/无 URL、src icon、icon 字符串、unsafe URL、title 回退、class）
- 使用共享 `isSafeUrl`、`renderIconSlot` 和组件翻译器。来源链接优先于调用方同名属性，图标保持装饰语义。
- 非英语可访问名称、装饰图标和来源 URL 的浏览器行为待复验。


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：2/9 ❌「尺寸不符」（`label-with-src` 74×21 vs 80×21；`label-with-icon-string` 71×21 vs 77×21）。

**根因**：官方 `styles.labelWithIcon` 在 `styles.label` 之后应用（padding-inline-start 从 spacing-2 改为
spacing-0-5）；Vue 侧 `.astryx-citation--with-icon`(0,1,0) 被 label 基座
`.astryx-citation[data-variant='label']`(0,2,0) 的 `padding-inline` 反压 → 左内边距多 6px。
（React 侧 `<link rel=preload>` 是 React 19 的图片预加载产物，harness 测量会跳过无盒节点，不是差异来源。）

**修法**：`Citation.vue` 改为 `.astryx-citation[data-variant='label'].astryx-citation--with-icon`(0,3,0)。

**修复后**：9/9 ✅、最大差异率 0.000%。
