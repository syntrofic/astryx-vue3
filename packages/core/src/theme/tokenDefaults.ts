// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/theme/tokenDefaults.ts

/**
 * @file tokenDefaults.ts
 * @input 各令牌族的默认值（tokens.stylex.ts + domainTokenDefaults）
 * @output tokenDefaults：全部 Astryx 令牌默认值，一张扁平表
 * @position 纯主题数据；defineTheme、令牌决议器与主题 CSS 生成器读取它。
 */

import {domainTokenDefaults} from './domainTokenDefaults';
import {
  borderDefaults,
  colorDefaults,
  durationDefaults,
  easeDefaults,
  focusDefaults,
  fontWeightDefaults,
  radiusDefaults,
  shadowDefaults,
  sizeDefaults,
  spacingDefaults,
  textSizeDefaults,
  typeScaleDefaults,
  typographyDefaults,
} from './tokens.stylex';

/** All Astryx token defaults as a flat map. Useful for resolving full token sets. */
export const tokenDefaults: Record<string, string> = {
  ...colorDefaults,
  ...spacingDefaults,
  ...sizeDefaults,
  ...borderDefaults,
  ...focusDefaults,
  ...radiusDefaults,
  ...shadowDefaults,
  ...durationDefaults,
  ...easeDefaults,
  ...typographyDefaults,
  ...textSizeDefaults,
  ...fontWeightDefaults,
  ...typeScaleDefaults,
  ...domainTokenDefaults,
};
