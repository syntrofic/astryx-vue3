// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file themeTiming.test.ts
 * @input motion/themeTiming.ts 的读侧
 * @output easedProgress 的进度/速度、resolveTiming 的解析、readThemeTokens 的
 *   默认令牌回退、readThemeTiming 在无 transition 时返回 null、
 *   readThemeTimingOrInstant 的立即落地
 */

import {afterEach, describe, expect, it} from 'vitest';
import {
  declaredTimingTokens,
  easedProgress,
  readThemeTiming,
  readThemeTimingOrInstant,
  readThemeTokens,
  readThemeTokenText,
  resolveTiming,
} from './themeTiming';

afterEach(() => {
  document.body.innerHTML = '';
});

function element(styles: Record<string, string> = {}): HTMLElement {
  const el = document.createElement('div');
  for (const [name, value] of Object.entries(styles)) {
    el.style.setProperty(name, value);
  }
  document.body.appendChild(el);
  return el;
}

describe('easedProgress', () => {
  it('0→1 进度，零长度立即到 1', () => {
    const curve = easedProgress(0.4, x => x);
    expect(curve.duration).toBe(0.4);
    expect(curve.at(0)).toBe(0);
    expect(curve.at(0.2)).toBeCloseTo(0.5, 6);
    expect(curve.at(0.4)).toBe(1);
    expect(curve.at(0.8)).toBe(1);
    const instant = easedProgress(0, x => x);
    expect(instant.at(0)).toBe(1);
    expect(instant.velocity(0)).toBe(0);
  });

  it('速度为正、终点为 0', () => {
    const curve = easedProgress(0.3, x => x * x);
    expect(curve.velocity(0.05)).toBeGreaterThan(0);
    expect(curve.velocity(0.3)).toBe(0);
  });
});

describe('resolveTiming', () => {
  it('直接解析时长与贝塞尔 easing', () => {
    const el = element();
    expect(resolveTiming(el, {duration: '410ms', easing: 'ease-in-out'})).toEqual({
      ms: 410,
      points: [0.42, 0, 0.58, 1],
    });
    expect(resolveTiming(el, {duration: '0.5s'}).ms).toBeCloseTo(500, 6);
  });

  it('非时间/非贝塞尔返回 null（探针解析失败）', () => {
    const el = element();
    const resolved = resolveTiming(el, {
      duration: 'not-a-time',
      easing: 'steps(2)',
    });
    expect(resolved.ms).toBeNull();
    expect(resolved.points).toBeNull();
  });
});

describe('主题 timing 令牌', () => {
  it('声明值与官方 core 默认一致', () => {
    expect(declaredTimingTokens['--duration-medium']).toBe('410ms');
    expect(declaredTimingTokens['--ease-move']).toBe(
      'cubic-bezier(0.24, 1, 0.4, 1)',
    );
  });

  it('readThemeTokenText 在无令牌时回退声明值', () => {
    const el = element();
    expect(readThemeTokenText(el, '--duration-medium')).toBe('410ms');
    expect(readThemeTokenText(el, '--ease-standard')).toBe(
      'cubic-bezier(0.24, 1, 0.4, 1)',
    );
  });

  it('元素上的令牌覆盖声明值', () => {
    const el = element({'--duration-medium': '120ms'});
    expect(readThemeTokenText(el, '--duration-medium')).toBe('120ms');
    const tokens = readThemeTokens(el, {
      duration: '--duration-medium',
      easing: '--ease-move',
    });
    expect(tokens.ms).toBe(120);
    expect(tokens.points).toEqual([0.24, 1, 0.4, 1]);
  });

  it('readThemeTiming 读元素自己的 transition', () => {
    const el = element({
      'transition-duration': '250ms',
      'transition-timing-function': 'cubic-bezier(0.42, 0, 0.58, 1)',
    });
    const curve = readThemeTiming(el);
    expect(curve).not.toBeNull();
    expect(curve?.duration).toBeCloseTo(0.25, 6);
    expect(curve?.at(0.125)).toBeCloseTo(0.5, 3);
  });

  it('无 transition 时 readThemeTiming 为 null，OrInstant 立即落地', () => {
    const el = element();
    expect(readThemeTiming(el)).toBeNull();
    expect(
      readThemeTiming(el, {duration: '--duration-medium', easing: '--ease-move'}),
    ).not.toBeNull();
    const instant = readThemeTimingOrInstant(null, {
      duration: '--duration-medium',
      easing: '--ease-move',
    });
    expect(instant.duration).toBe(0);
    expect(instant.at(0)).toBe(1);
  });
});
