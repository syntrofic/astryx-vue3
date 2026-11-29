/**
 * 令牌解析 —— 移植上游 apps/docsite/src/docs/tokenResolution.ts。
 * 站点 astryx 主题输入 + core tokenDefaults 合并解析（light-dark 对按 mode 取值），
 * 供令牌表展示 canonical 值；表本身的视觉隔离在嵌套 neutral Theme 里完成。
 */
import {computed, type Ref} from 'vue';
import {resolveThemeTokens} from '@syntrofic/core/theme';
import {astryxTheme} from '../../theme';

export type DocsMode = 'light' | 'dark';

/** 解析站点主题的全部令牌（上游 getSiteThemeTokens）。 */
export function useSiteThemeTokens(mode: Ref<DocsMode>) {
  return computed<Record<string, string>>(() => {
    const tokens = resolveThemeTokens(astryxTheme as never, {mode: mode.value}) as
      | Record<string, string>
      | undefined;
    return tokens ?? {};
  });
}

/** 取令牌值；缺失时返回 undefined。 */
export function tokenValue(
  tokens: Record<string, string>,
  name: string,
): string | undefined {
  return tokens[name] ?? tokens[`--${name}`];
}

/** 列前缀过滤 + 按名称排序（上游 orderedTokenNames 以对象键序为准 —— 这里按名称稳定排序）。 */
export function tokensWithPrefix(
  tokens: Record<string, string>,
  prefix: string,
): {name: string; value: string}[] {
  return Object.entries(tokens)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, value]) => ({name: key, value}))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, {numeric: true}));
}

/** 取字体栈的第一项顶层 family（上游 primaryFamily）。 */
export function primaryFamily(value: string): string {
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (ch === ',' && depth === 0) return value.slice(0, i).trim().replace(/^["']|["']$/g, '');
  }
  return value.trim().replace(/^["']|["']$/g, '');
}
