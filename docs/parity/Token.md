# Token 一致性报告

- 官方来源：`src/Token/Token.tsx`（631 行）、`TokenLink.tsx`（154 行）、`TokenNamingContext.ts` + `Token.doc.mjs`
- Vue 实现：`packages/core/src/components/Token/`
- 历史主分支的 DOM、样式和行为结果已记录。可移除链接和委托点击待浏览器复验。
- 覆盖：fixtures 30 条（默认、尺寸×3、全部 11 色、icon、description、endContent、label-hidden、href、href+disabled、disabled、class）
- 已登记偏差：
  - `content` 值 ⚠️（remove 按钮 `::after` 的 `content: ""` 引号归一化差异）。
- 共享 LinkProvider、点击委托、文本方向和翻译均已接入。链接和删除按钮并列，禁用动作可聚焦并阻止激活。`TokenColor` 从 `TokenColorMap` 派生。
- **`TokenNamingContext` 已接线**（2026-11-27）：`Token/TokenNamingContext.ts` 为官方
  `createSharedContext('TokenNamingContext', 1, null)` 的 Vue 等价（typed InjectionKey，
  与官方一致**不公开导出**）；`Token.vue` `inject` 后——可交互分支内层隐形 button
  在 `aria-labelledby` 缺省时以 `naming.actionName` 作 `aria-label`；remove 按钮的
  `@astryx.token.remove` catalog key 的 label 参数取 `naming.removeName ?? label`。
  消费方是 PowerSearch 的 token 槽（`PowerSearchTokenChip`，以 fullText 同时命名两者）。
  行为测试：`Token.test.ts` 的命名 context 两个用例（provide 后 action/remove 用
  fullText；无 context 回退 label 命名）。
- 待浏览器复验普通点击、修饰键、中键、触摸，以及弹层触发器和禁用按钮的焦点。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- `token-extra.css` 补 interactionOverlayStyles 的 `pressReleaseAnimation`：`[data-astryx-press='fading']` 播放共享 `astryx-interaction-overlay-release`（按压强度 1 → 0，`--duration-exit` / `--ease-exit`，Reduce Motion 下 `min(var(--duration-exit), 200ms)`）；此前 fading 臂停在强度 1。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
