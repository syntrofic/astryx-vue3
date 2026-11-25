// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/url.ts（51 行）+ 其依赖的
// src/utils/safeUrl.ts（共享导航策略，逐字内联）。

/**
 * @file Markdown.url.ts
 * @input 不可信的 Markdown 链接/图片目标
 * @output parser 是否保留该目标；目标规范化形式
 * @position parser 的 URL 规则。渲染器信任已解析节点、不再自行检查 scheme；
 *   `v-html` 场景同样先经这里清洗（本组件本身不输出 v-html，见 README 说明）。
 *
 * TEMP-PENDING（共享 utils）：官方 `isSafeMarkdownParserUrl` 依赖
 * `src/utils/safeUrl.ts` 的 `sanitizeUrl`。本仓库的 `packages/core/src/utils/`
 * 由 Lead/Tier 0 维护且本任务禁止修改；Link 已在其目录内做了同款逐字副本
 * （`components/Link/safeUrl.ts`，但未从公共 index 导出）。这里同样按官方源码
 * 逐字内联同一策略，保证与官方**完全一致**的阻断集合与规范化行为：
 * - 阻断 `javascript:`、`vbscript:`、`data:text/html`（大小写/控制字符/冒号后空格混淆均按官方归一化处理）；
 * - Markdown 额外阻断**所有** `data:` URL；
 * - 空白目标保持空串（渲染为文本/`[alt]`）。
 * Tier 0 的 `utils/safeUrl.ts` 就位后应改为共享导入并删除本副本。
 */

/** 官方 `utils/safeUrl.ts` 的 `normalizeUrl`：去掉控制字符并 trim。 */
function normalizeUrl(url: string): string {
  // eslint-disable-next-line no-control-regex -- inspect schemes without browser-ignored controls
  return url.replace(/[\x00-\x1f\x7f]/g, '').trim();
}

/** scheme 比较形式：小写，并去掉 scheme 冒号后被 data URL 媒体类型忽略的空格。 */
function comparableUrl(normalized: string): string {
  return normalized.toLowerCase().replace(/^([a-z][a-z\d+.-]*:) +/, '$1');
}

/** 官方 `utils/safeUrl.ts` 的 `sanitizeUrl`：返回规范化 URL，被阻断 scheme 返回 null。 */
export function sanitizeUrl(url: string): string | null {
  const normalized = normalizeUrl(url);
  const lower = comparableUrl(normalized);
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return null;
  }
  return normalized;
}

/**
 * Markdown 在共享导航规则之上阻断**任何** `data:` URL（任意媒体类型）；
 * 判定跑在共享规则的规范化形式上（官方 `DATA_SCHEME_PATTERN`）。
 */
const DATA_SCHEME_PATTERN = /^data:/i;

/** parser 是否保留链接/图片目的地（官方 `isSafeMarkdownParserUrl`）。 */
export function isSafeMarkdownParserUrl(url: string): boolean {
  const normalized = sanitizeUrl(url);
  return normalized !== null && !DATA_SCHEME_PATTERN.test(normalized);
}

/**
 * 链接/图片节点存储的目的地：共享规则的规范化形式（去掉控制字符与外侧空白），
 * 因此空目标就是空串、渲染器可直接使用；被阻断的目标原样返回、交给安全检查拒绝。
 * （官方 `normalizedMarkdownDestination`）
 */
export function normalizedMarkdownDestination(url: string): string {
  return sanitizeUrl(url) ?? url;
}

/**
 * 不是来自解析文本的导航 URL（例如插件配置里的 base URL），用 parser 的规则检查；
 * 返回规范化 URL 或 null（官方 `sanitizeMarkdownLinkUrl`）。
 */
export function sanitizeMarkdownLinkUrl(url: string): string | null {
  const normalized = sanitizeUrl(url);
  return normalized === null ||
    normalized === '' ||
    DATA_SCHEME_PATTERN.test(normalized)
    ? null
    : normalized;
}
