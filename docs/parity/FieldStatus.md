# FieldStatus 一致性报告

- 官方来源：`packages/core/src/FieldStatus/FieldStatus.tsx`（263 行）+
  `useFieldStatusAnnouncement.ts`（45 行）+ `index.ts`（37 行）+ `FieldStatus.doc.mjs`；
  入场动画来自 `src/hooks/useEntryAnimation.ts`
- Vue 实现：`packages/core/src/components/FieldStatus/`
- 历史验收：DOM ✅（8 fixtures）/ 样式 ✅（keys 8 · ✅ 8 · ❌ 0）/ 行为 ✅（单测 15 用例）。
  最新的主题自定义变体和三种补齐的入场动画待验收。
- 覆盖：fixtures 8 条：attached（warning/error/success）、detached（warning/error/success）、
  deprecated `tooltip` variant、长消息换行。单测另覆盖：live region 播报（error → assertive，
  warning → polite，消息变化重新播报）、`id` 透传（Field 的 status.messageID 连线）、
  `aria-*`/事件透传、xstyle。
- Vue 入场动画使用类名和独立样式文件 `entryAnimation.css`。slideDown、slideUp、fadeIn 和
  scaleIn 使用固定版的关键帧、时长、缓动和填充模式，系统启用减少动态效果时关闭动画。
- 动画资格在 setup 时读取首帧标记和 Vue 已绑定的水合节点，浏览器水合仍待验收。
- 所有非 `attached` 变体使用独立消息框布局，包含由主题扩展的变体。`detached` 同时显示状态图标。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/FieldStatus
  node scripts/parity/parity-dom.mjs FieldStatus
  node scripts/parity/parity-css.mjs FieldStatus
  ```


## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**修复前**：1/8 ❌ `deprecated-tooltip-variant` 官方 800×36 vs Vue 800×20。

**根因**：官方实现是 `variant === 'attached' ? styles.attached : styles.detached` —— **任何非 attached
变体（含 `tooltip`）都拿 detached 盒模型**；Vue 的 CSS 只匹配了 `[data-variant='detached']`，
tooltip 变体丢了 margin/padding。

**修法**：`FieldStatus.vue` 的 detached 规则选择器加 `[data-variant='tooltip']`。

**修复后**：8/8 ✅、最大差异率 0.000%。

## props API 差异（审计残留说明）

- **联合分支**：官方 `FieldStatusProps` 含 deprecated `variant: 'tooltip'` 的
  overload 分支。本地 `FieldStatusProps` 已扩为同形联合，保留该分支（含
  deprecation 注释），与官方分支结构一致。
