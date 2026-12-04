/**
 * 令牌表共享解析 —— 移植上游 apps/docsite/src/components/tokens/helpers.ts。
 * 色板解析以嵌套 neutral Theme 的输入令牌为准（canonical 基础主题），
 * light-dark() 与 [light, dark] 对按 mode 取单边，不做引用递归。
 */
import {tokenDefaults, type TokenValue} from '@syntrofic/core/theme';
import {neutralTheme} from '@syntrofic/theme-neutral/built';

// borderDefaults 在上游 core 导出；我们的 core 若无该导出则从 tokenDefaults 已含，
// 这里保持一致的前缀合并语义（缺失时为空对象）。
import * as themeModule from '@syntrofic/core/theme';
import officialColorTokenOrder from './officialColorTokenOrder.json';

const borderDefaults: Record<string, TokenValue> =
  (themeModule as Record<string, unknown>).borderDefaults as Record<string, TokenValue> ?? {};

const extraDefaults: Record<string, TokenValue> = {...borderDefaults};

function resolveValue(value: TokenValue, mode: 'light' | 'dark'): string {
  if (Array.isArray(value)) {
    return mode === 'dark' ? value[1] : value[0];
  }
  if (typeof value !== 'string') {
    return String(value);
  }
  const prefix = 'light-dark(';
  if (value.startsWith(prefix) && value.endsWith(')')) {
    const inner = value.slice(prefix.length, -1);
    const commaIdx = inner.indexOf(',');
    if (commaIdx !== -1) {
      const light = inner.slice(0, commaIdx).trim();
      const dark = inner.slice(commaIdx + 1).trim();
      return mode === 'dark' ? dark : light;
    }
  }
  return value;
}

function inputTokensOf(theme: unknown): Record<string, TokenValue> | null {
  if (theme == null || typeof theme !== 'object') return null;
  const t = theme as Record<string, unknown>;
  if (t.__inputTokens && typeof t.__inputTokens === 'object') {
    return t.__inputTokens as Record<string, TokenValue>;
  }
  if (t.tokens && typeof t.tokens === 'object') {
    return t.tokens as Record<string, TokenValue>;
  }
  return null;
}

function buildTokenMap(
  inputTokens: Record<string, TokenValue> | null,
  mode: 'light' | 'dark',
): Record<string, string> {
  const resolved: Record<string, string> = {};
  for (const [key, value] of Object.entries(tokenDefaults)) {
    resolved[key] = resolveValue(value as TokenValue, mode);
  }
  for (const [key, value] of Object.entries(extraDefaults)) {
    resolved[key] = resolveValue(value, mode);
  }
  if (inputTokens) {
    for (const [key, value] of Object.entries(inputTokens)) {
      if (value !== undefined) {
        resolved[key] = resolveValue(value, mode);
      }
    }
  }
  return resolved;
}

const neutralInput = inputTokensOf(neutralTheme);
const lightTokens = buildTokenMap(neutralInput, 'light');
const darkTokens = buildTokenMap(neutralInput, 'dark');

/** 上游 useResolveTokenForMode：按指定 mode 取 neutral canonical 值。 */
export function resolveTokenForMode(name: string, mode: 'light' | 'dark'): string {
  return mode === 'dark' ? (darkTokens[name] ?? '') : (lightTokens[name] ?? '');
}

/** 上游 hasDualMode 恒为 true。 */
export const hasDualMode = true;

const COLOR_TOKEN_RANK = new Map(
  (officialColorTokenOrder as string[]).map((name, i) => [name, i]),
);

function sortKeys(keys: string[]): string[] {
  return keys
    .map((key, index) => ({key, index}))
    .sort((a, b) => {
      const ra = COLOR_TOKEN_RANK.get(a.key);
      const rb = COLOR_TOKEN_RANK.get(b.key);
      if (ra != null && rb != null) return ra - rb;
      if (ra != null) return -1;
      if (rb != null) return 1;
      return a.index - b.index;
    })
    .map(entry => entry.key);
}

/**
 * 上游 getTokensByPrefix：theme.tokens ∪ tokenDefaults ∪ borderDefaults 键集、
 * 按前缀过滤。官网 astryx 主题只覆盖少量品牌色，其余行序跟 colorDefaults。
 * 我们的站点主题快照带有大量计算色覆盖，键序会打乱 Color 表，因此 Color
 * 前缀按 2026-12-04 官方 /docs/tokens 表的行序排列。
 */
export function getTokensByPrefix(
  themeTokens: Record<string, unknown>,
  prefix: string,
): string[] {
  const allKeys = new Set([
    ...Object.keys(themeTokens),
    ...Object.keys(tokenDefaults),
    ...Object.keys(extraDefaults),
  ]);
  const keys = [...allKeys].filter(k => k.startsWith(prefix));
  return prefix === '--color-' ? sortKeys(keys) : keys;
}
