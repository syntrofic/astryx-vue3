// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/motion/themeTiming.ts（319 行，逐函数等价）

/**
 * @file themeTiming.ts
 * @input 一个元素，以及给一次 motion 定时的 CSS 或主题令牌
 * @output readThemeTiming：把一次 motion 定时为 0→1 的缓动进度（一个 MotionCurve），
 *   读元素自己的 transition 或其所在主题的令牌；readThemeTimingOrInstant；readThemeTokens /
 *   resolveTiming；readThemeTokenText；easedProgress
 * @position motion foundation（core 内部）。由点击/按键/程序启动的 motion 用它从主题
 *   读时长与 easing。
 *
 * 语义差异（Vue 版）：官方经 StyleX token 文件读声明值；本仓库的 tokens 常量由
 * `theme/tokens.stylex.ts` 提供，`resolveTokenReferences` 复用 `theme/tokenReferences.ts`。
 * 其余逻辑逐行一致。
 */

import type {MotionCurve} from './animator';
import {cubicBezier} from './bezier';
import {parseCssEasing, parseMotionRoleValue} from './roles';
import type {MotionCurvePoints} from './roleValue';
import {resolveTokenReferences} from '../theme/tokenReferences';
import type {
  DurationVarName,
  EaseVarName,
} from '../theme/tokens.stylex';

/**
 * core 为每个 timing 令牌声明的值（与令牌文件一致）。Vue 版把声明值内联，
 * 避免在 SSR 上运行 StyleX 令牌模块。
 */
export const declaredTimingTokens: Readonly<
  Record<DurationVarName | EaseVarName, string>
> = {
  '--duration-fast-min': '130ms',
  '--duration-fast': '175ms',
  '--duration-fast-max': '230ms',
  '--duration-medium-min': '310ms',
  '--duration-medium': '410ms',
  '--duration-medium-max': '550ms',
  '--duration-slow-min': '730ms',
  '--duration-slow': '975ms',
  '--duration-slow-max': '1300ms',
  '--duration-exit': 'var(--duration-fast)',
  '--ease-standard': 'cubic-bezier(0.24, 1, 0.4, 1)',
  '--ease-entrance': 'cubic-bezier(0.24, 1, 0.4, 1)',
  '--ease-move': 'cubic-bezier(0.24, 1, 0.4, 1)',
  '--ease-exit': 'cubic-bezier(0.3, 0, 0.6, 0.6)',
};

/** 给一次 motion 定时的主题令牌。 */
export interface ThemeTimingTokens {
  readonly duration: DurationVarName;
  readonly easing: EaseVarName;
}

/** 已解析的时长与 easing；各自无法解析时为 null。 */
export interface ResolvedTiming {
  /** 毫秒，≥ 0。 */
  readonly ms: number | null;
  readonly points: MotionCurvePoints | null;
}

/**
 * `seconds` 内从 0 到 1 的缓动进度，作为速度单位为 进度/秒 的 MotionCurve。
 * 零长度曲线处于终点。`jumps`（`steps()` 之类的跳变）处不带速度；取跳变前后
 * 较缓的斜率。
 */
export function easedProgress(
  seconds: number,
  ease: (x: number) => number,
  {jumps = false}: {readonly jumps?: boolean} = {},
): MotionCurve {
  const at = (t: number) =>
    seconds <= 0 || t >= seconds ? 1 : ease(Math.max(0, t) / seconds);
  const step = Math.min(1e-3, seconds / 100);
  return {
    duration: seconds,
    at,
    velocity: t => {
      if (seconds <= 0 || t >= seconds) {
        return 0;
      }
      const before = Math.max(0, t - step);
      const after = Math.min(seconds, t + step);
      if (!jumps) {
        return (at(after) - at(before)) / (after - before);
      }
      const here = at(t);
      const slopes: number[] = [];
      if (t > before) {
        slopes.push((here - at(before)) / (t - before));
      }
      if (after > t) {
        slopes.push((at(after) - here) / (after - t));
      }
      return slopes.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
    },
  };
}

function firstDurationMs(style: CSSStyleDeclaration): number | null {
  return parseMotionRoleValue(
    'duration',
    style.transitionDuration.split(',')[0] ?? '',
  );
}

/** computed style 中第一条 transition 的 easing 文本。 */
function firstEasingText(style: CSSStyleDeclaration): string {
  return style.transitionTimingFunction.split(/,(?![^(]*\))/)[0] ?? '';
}

/** computed style 中第一条 transition 的 easing 控制点。 */
function firstEasing(style: CSSStyleDeclaration): MotionCurvePoints | null {
  return parseCssEasing(firstEasingText(style));
}

/** 浏览器实际播放的 easing（`linear()`/`steps()` 等非贝塞尔）。无 Web Animations 时为 null。 */
function browserEasing(
  doc: Document,
  text: string,
): ((x: number) => number) | null {
  const view = doc.defaultView;
  if (
    typeof view?.Animation !== 'function' ||
    typeof view.KeyframeEffect !== 'function'
  ) {
    return null;
  }
  let animation: Animation;
  try {
    animation = new view.Animation(
      new view.KeyframeEffect(null, null, {
        duration: 1000,
        easing: text,
        fill: 'both',
      }),
      null,
    );
  } catch {
    return null;
  }
  return x => {
    animation.currentTime = Math.min(1, Math.max(0, x)) * 1000;
    return animation.effect?.getComputedTiming().progress ?? 1;
  };
}

function progressOf(
  doc: Document,
  {ms, points}: ResolvedTiming,
  easing: string,
): MotionCurve | null {
  if (ms == null || ms <= 0) {
    return null;
  }
  if (points != null) {
    return easedProgress(ms / 1000, cubicBezier(points));
  }
  const ease = browserEasing(doc, easing);
  return ease == null ? null : easedProgress(ms / 1000, ease, {jumps: true});
}

/**
 * CSS 里写的时长与 easing，按元素所在处 transition 的解析方式解析。纯时间或
 * easing 直接解析；`calc()` 等经隐藏探针的 transition 解析。时长不是 ≥0 的时间
 * 时为 null；easing 不是三次贝塞尔时为 null。
 */
export function resolveTiming(
  element: Element,
  {duration, easing}: {readonly duration?: string; readonly easing?: string},
): ResolvedTiming {
  const plainMs =
    duration == null ? null : parseMotionRoleValue('duration', duration);
  const plainPoints = easing == null ? null : parseCssEasing(easing);
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  const needsMs = duration != null && plainMs == null;
  const needsPoints = easing != null && plainPoints == null;
  if (view == null || (!needsMs && !needsPoints)) {
    return {ms: plainMs, points: plainPoints};
  }
  const probe = doc.createElement('span');
  probe.style.setProperty('display', 'none', 'important');
  const takes = (property: string, value: string) => {
    probe.style.setProperty(property, value, 'important');
    return probe.style.getPropertyValue(property) !== '';
  };
  const hasMs = needsMs && takes('transition-duration', duration);
  const hasPoints = needsPoints && takes('transition-timing-function', easing);
  (doc.body ?? doc.documentElement).append(probe);
  try {
    const style = view.getComputedStyle(probe);
    return {
      ms: hasMs ? firstDurationMs(style) : plainMs,
      points: hasPoints ? firstEasing(style) : plainPoints,
    };
  } finally {
    probe.remove();
  }
}

/** `style` 中 `token` 的值：缺失时用 core 声明的默认值（其引用也在 `style` 中解析）。 */
function tokenValue(
  style: CSSStyleDeclaration,
  token: DurationVarName | EaseVarName,
): string {
  const own = style.getPropertyValue(token).trim();
  if (own !== '') {
    return own;
  }
  const declared: Record<string, string> = {};
  for (const [name, value] of Object.entries(declaredTimingTokens)) {
    declared[name] = style.getPropertyValue(name).trim() || value;
  }
  return resolveTokenReferences(declared)[token] ?? '';
}

/** 元素所在处主题令牌的时长与 easing，按 transition 的解析方式解析。 */
export function readThemeTokens(
  element: Element,
  {
    duration,
    easing,
  }: {readonly duration?: DurationVarName; readonly easing?: EaseVarName},
): ResolvedTiming {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (style == null) {
    return {ms: null, points: null};
  }
  return resolveTiming(element, {
    duration: duration == null ? undefined : tokenValue(style, duration),
    easing: easing == null ? undefined : tokenValue(style, easing),
  });
}

/** 元素所在处 timing 令牌的文本（自身值或 core 默认值，引用也在该处解析）。 */
export function readThemeTokenText(
  element: Element,
  token: DurationVarName | EaseVarName,
): string | null {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return style == null ? null : tokenValue(style, token);
}

/**
 * 给 `element` 的一次 motion 定时的 0→1 缓动进度，速度单位 进度/秒。
 * 无 tokens 时读元素自己的 transition（其样式表应用主题令牌）；有 tokens 时按
 * readThemeTokens 读。时长为非正或浏览器不播该 easing 时为 null。
 */
export function readThemeTiming(
  element: Element,
  tokens?: ThemeTimingTokens,
): MotionCurve | null {
  const doc = element.ownerDocument;
  const style = doc.defaultView?.getComputedStyle(element);
  if (style == null) {
    return null;
  }
  if (tokens != null) {
    const easing = tokenValue(style, tokens.easing);
    const duration = tokenValue(style, tokens.duration);
    return progressOf(doc, resolveTiming(element, {duration, easing}), easing);
  }
  const easing = firstEasingText(style);
  return progressOf(
    doc,
    {ms: firstDurationMs(style), points: parseCssEasing(easing)},
    easing,
  );
}

/** 上面函数的「无法解析则立即」形式：无曲线长度，motion 立即落位。 */
export function readThemeTimingOrInstant(
  element: Element | null,
  tokens: ThemeTimingTokens,
): MotionCurve {
  return (
    (element == null ? null : readThemeTiming(element, tokens)) ??
    easedProgress(0, x => x)
  );
}
