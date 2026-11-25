// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/invertedSurfaceSide.ts
//           + src/hooks/mediaSide.ts（pickInvertedSide）与 src/theme/contrast.ts 的最小等价

/**
 * @file toastColor.ts
 * @input 主题解析后的具体颜色令牌（"light-dark()" 已解析为 hex/rgb）
 * @output `invertedSideIn` / `pickInvertedSide` / `contrastRatio` / 表面令牌类型
 * @position Toast 私有纯色数学：决定 toast 卡片的文字取哪一面（MediaTheme mode）。
 *
 * 与官方逐条一致的规则：
 * - 填充色透明或无法解析 → null（调用方回退到页面模式）；
 * - 环境文字（ambient）不参与：toast 卡片是自有填充，官方传给 pickInvertedSide
 *   的 ambient 为 null；
 * - on-dark / on-light 对比度更高的一侧获胜，平局取 dark。
 *
 * 说明：官方 `contrast.ts` 是完整模块（含 alpha 合成、HCT 等大量颜色空间）；
 * Toast 只需要 WCAG 相对亮度对比度，这里按同一公式实现最小子集。
 */

import {parseColor} from '../../theme/color';

/** The inverted surfaces whose fill the theme knows. */
export type InvertedSurfaceToken =
  | '--color-background-inverted'
  | '--color-background-error-inverted';

/** The side a surface's content takes. */
export type MediaSide = 'dark' | 'light';

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** WCAG 2.x 相对亮度（sRGB，0–1）。 */
function relativeLuminance({r, g, b}: RGBA): number {
  const channel = (value: number): number => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.x 对比度：(L1 + 0.05) / (L2 + 0.05)，参数顺序无关。 */
export function contrastRatio(first: RGBA, second: RGBA): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * 官方 `pickInvertedSide`：表面文字取在表面填充色上对比度更高的 on-color；
 * 环境文字已经足够可读时返回 'off'（Toast 传 ambient=null，因此恒为 dark/light）。
 */
export function pickInvertedSide(
  background: RGBA,
  ambient: RGBA | null,
  onDark: RGBA | null,
  onLight: RGBA | null,
): 'dark' | 'light' | 'off' | null {
  if (onDark === null || onLight === null) {
    return null;
  }
  const dark = contrastRatio(onDark, background);
  const light = contrastRatio(onLight, background);
  if (ambient !== null) {
    const own = contrastRatio(ambient, background);
    if (own >= dark && own >= light) {
      return 'off';
    }
  }
  return dark >= light ? 'dark' : 'light';
}

/**
 * 官方 `invertedSideIn`：一个反转表面在指定页面模式下的文字侧。
 * 透明填充或无法解析颜色时返回 null。
 */
export function invertedSideIn(
  resolved: Record<string, string>,
  token: InvertedSurfaceToken,
): MediaSide | null {
  const fill = parseColor(resolved[token] ?? '');
  if (fill === null || fill.a < 1) {
    return null;
  }
  const side = pickInvertedSide(
    fill,
    null,
    parseColor(resolved['--color-on-dark'] ?? ''),
    parseColor(resolved['--color-on-light'] ?? ''),
  );
  return side === 'dark' || side === 'light' ? side : null;
}
