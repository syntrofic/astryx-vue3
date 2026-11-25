// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file themeMotion.test.ts
 * @input theme/themeMotion.ts 与 defineTheme 的 motion 接线
 * @output 旋钮默认/夹取、MotionScaleConfig 展开、tempo 生成 duration 令牌 +
 *   `--_astryx-motion-tempo`、character 曲线、extend 合并、显式 tokens 优先、
 *   generateThemeRules 实际输出
 */

import {describe, expect, it} from 'vitest';
import {defineTheme} from './defineTheme';
import {
  CHARACTER_EASE,
  MOTION_TEMPO_PROPERTY,
  TEMPO_RANGE,
  durationTokensAt,
  expandMotionScale,
  expandThemeMotion,
  preTempoName,
  resolveMotionKnobs,
  resolveThemeMotion,
} from './themeMotion';
import {generateThemeRules} from './generateThemeRules';

describe('resolveMotionKnobs', () => {
  it('默认 tempo 1 / standard / system', () => {
    expect(resolveMotionKnobs(undefined)).toEqual({
      tempo: 1,
      character: 'standard',
      reducedMotion: 'system',
      tempoIsSet: false,
    });
  });

  it('tempo 夹取到 0.75–1.5，非法 character 回退 standard', () => {
    expect(resolveMotionKnobs({tempo: 0.1}).tempo).toBe(TEMPO_RANGE.min);
    expect(resolveMotionKnobs({tempo: 9}).tempo).toBe(TEMPO_RANGE.max);
    expect(
      resolveMotionKnobs({Character: 'x'} as unknown as {tempo: number}).character,
    ).toBe('standard');
    expect(resolveMotionKnobs({tempo: Number.NaN}).tempoIsSet).toBe(false);
  });
});

describe('expandMotionScale / expandThemeMotion', () => {
  it('scale 展开 min = base × ratio、max = base ÷ ratio（5ms 取整）', () => {
    const tokens = expandMotionScale({fast: 175, medium: 410, ratio: 0.75});
    expect(tokens['--duration-fast']).toBe('175ms');
    expect(tokens['--duration-fast-min']).toBe('130ms');
    expect(tokens['--duration-fast-max']).toBe('235ms');
    expect(tokens['--duration-medium']).toBe('410ms');
    expect(tokens['--duration-medium-min']).toBe('310ms');
    expect(tokens['--duration-medium-max']).toBe('545ms');
    const slow = expandMotionScale({
      fast: 100,
      medium: 250,
      slow: 600,
      ratio: 0.8,
      easing: 'cubic-bezier(0, 0, 0.2, 1)',
    });
    expect(slow['--duration-slow']).toBe('600ms');
    expect(slow['--ease-standard']).toBe('cubic-bezier(0, 0, 0.2, 1)');
  });

  it('tempo 生成 duration × tempo、tempo 属性与 pre-tempo 令牌', () => {
    const tokens = expandThemeMotion({tempo: 1.5});
    expect(tokens['--duration-medium']).toBe('615ms');
    expect(tokens['--duration-fast']).toBe('263ms');
    expect(tokens[MOTION_TEMPO_PROPERTY]).toBe('1.5');
    expect(tokens[preTempoName('--duration-medium')]).toBe('410ms');
    // duration-exit 是引用，不写 tempo 值。
    expect(tokens['--duration-exit']).toBeUndefined();
  });

  it('tempo 不设置时不安放 tempo 属性', () => {
    expect(expandThemeMotion({character: 'crisp'})[MOTION_TEMPO_PROPERTY]).toBeUndefined();
  });

  it('character 选择 entrance/move 曲线（standard 沿用主题 standard）', () => {
    expect(expandThemeMotion({character: 'crisp'})['--ease-move']).toBe(
      CHARACTER_EASE.crisp,
    );
    expect(expandThemeMotion({character: 'expressive'})['--ease-entrance']).toBe(
      CHARACTER_EASE.expressive,
    );
    // standard 是主题的 --ease-standard（显式设置 character 时写入该值）。
    expect(expandThemeMotion({character: 'standard'})['--ease-move']).toBe(
      'cubic-bezier(0.24, 1, 0.4, 1)',
    );
  });

  it('MotionScaleConfig 的时长赢过 tempo', () => {
    const tokens = expandThemeMotion({
      tempo: 1.5,
      fast: 100,
      medium: 250,
      ratio: 0.75,
    });
    expect(tokens['--duration-medium']).toBe('250ms');
    expect(tokens['--duration-fast']).toBe('100ms');
    // tempo 仍写给它自己（spring）。
    expect(tokens[MOTION_TEMPO_PROPERTY]).toBe('1.5');
    expect(tokens[preTempoName('--duration-medium')]).toBe('250ms');
  });

  it('durationTokensAt 只缩放非引用令牌', () => {
    const tokens = durationTokensAt(1);
    expect(tokens['--duration-medium']).toBe('410ms');
    expect(tokens['--duration-exit']).toBeUndefined();
  });
});

describe('defineTheme({motion})', () => {
  it('tempo 写入 tokens、可由 generateThemeRules 输出', () => {
    const theme = defineTheme({name: 'tempoTheme', motion: {tempo: 1.5}});
    expect(theme.tokens['--duration-medium']).toBe('615ms');
    expect(theme.tokens[MOTION_TEMPO_PROPERTY]).toBe('1.5');
    expect(theme.__axes?.motion).toEqual({tempo: 1.5});
    const css = generateThemeRules(theme).join('\n');
    expect(css).toContain('--duration-medium: 615ms');
    expect(css).toContain(`${MOTION_TEMPO_PROPERTY}: 1.5`);
  });

  it('显式 tokens 赢过 motion 生成的令牌', () => {
    const theme = defineTheme({
      name: 'explicitTheme',
      motion: {tempo: 1.5},
      tokens: {'--duration-medium': '300ms'},
    });
    expect(theme.tokens['--duration-medium']).toBe('300ms');
    expect(theme.tokens['--duration-fast']).toBe('263ms');
  });

  it('extends 继承基主题 motion，子主题只覆盖它设置的旋钮', () => {
    const base = defineTheme({name: 'baseMotion', motion: {tempo: 1.25}});
    const child = defineTheme({
      name: 'childMotion',
      extends: base,
      motion: {character: 'expressive'},
    });
    // tempo 来自基主题（410 × 1.25 = 512.5 → 513ms），character 来自子主题。
    expect(child.tokens['--duration-medium']).toBe('513ms');
    expect(child.tokens[MOTION_TEMPO_PROPERTY]).toBe('1.25');
    expect(child.tokens['--ease-move']).toBe(CHARACTER_EASE.expressive);
    expect(child.__axes?.motion).toEqual({
      tempo: 1.25,
      character: 'expressive',
    });
  });

  it('MotionScaleConfig 在 defineTheme 中生效', () => {
    const theme = defineTheme({
      name: 'scaleTheme',
      motion: {fast: 100, medium: 250, ratio: 0.8},
    });
    expect(theme.tokens['--duration-medium']).toBe('250ms');
    expect(theme.tokens['--duration-medium-min']).toBe('200ms');
    expect(theme.tokens['--duration-medium-max']).toBe('315ms');
  });

  it('resolveThemeMotion 给出 animator/服务端读取的时长与 easing', () => {
    const theme = defineTheme({
      name: 'resolvedMotion',
      motion: {tempo: 1.5, character: 'crisp'},
    });
    const motion = resolveThemeMotion(theme);
    expect(motion.knobs.tempo).toBe(1.5);
    expect(motion.durations['--duration-medium']).toBe('615ms');
    expect(motion.easings['--ease-move']).toBe(CHARACTER_EASE.crisp);
    expect(motion.easings['--ease-standard']).toBe(
      'cubic-bezier(0.24, 1, 0.4, 1)',
    );
  });

  it('未设置 motion 的主题令牌与默认一致', () => {
    const theme = defineTheme({name: 'noMotion'});
    expect(theme.tokens['--duration-medium']).toBeUndefined();
    // Official resolveThemeGenerativeAxes always returns an object (empty
    // here): every defined theme carries `__axes`, possibly empty.
    expect(theme.__axes).toEqual({});
    expect(resolveThemeMotion(theme).durations['--duration-medium']).toBe(
      '410ms',
    );
  });
});
