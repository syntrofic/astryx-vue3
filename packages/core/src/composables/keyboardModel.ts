// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/keyboard/keyboardModel.ts

/**
 * @file keyboardModel.ts
 * @input Gboard 的滑动时长 / 曲线、Chrome 的上报时延（motion/android/keyboard 常量）
 * @output createKeyboardModel（keyboardLayoutGuide 的无时钟内核）、
 *   KeyboardTransition / KeyboardModel / KeyboardProfile / KeyboardCurve 类型
 * @position 键盘布局 guide 的状态机；把 visualViewport 上报与焦点变化推断成一次
 *   transition（何时开始、多长、曲线）。纯逻辑，可注入时间测试。
 *
 * 语义差异（Vue 版）：官方从 `motion/android/keyboard.ts` 与 `motion/bezier.ts`
 * 读常量/曲线函数；Vue 仓库尚未移植 motion 子系统，故把实测常量与
 * cubic-bezier 求值内联在本文件（数值逐字来自官方 motion/android/keyboard.ts）。
 * 官方 rideKeyboard（animator 驱动）仍未移植，见 docs/parity/composables.md。
 */

/** guide 读取哪套键盘节奏。目前只识别 Chrome（VirtualKeyboard API）。 */
export type KeyboardProfile = 'chromium';

/** 一段缓动滑动：transition 播放的曲线（Gboard 上升/下降）。 */
export interface KeyboardCurve {
  /** 时长，ms。 */
  readonly durationMs: number;
  /** 三次贝塞尔控制点。 */
  readonly points: readonly [number, number, number, number];
}

/** 键盘遮挡的变化方式。 */
export type KeyboardTransitionKind = 'show' | 'hide' | 'change';

/** guide 上报的一次键盘遮挡变化。 */
export interface KeyboardTransition {
  readonly kind: KeyboardTransitionKind;
  /** `start` 时呈现的 inset，CSS px。 */
  readonly from: number;
  /** 键盘静止后的 inset，CSS px。 */
  readonly to: number;
  /**
   * 键盘开始移动的时刻，document timeline 的 ms（`performance.now()`）。
   * Chrome 上报的滑动会回拨到 Gboard 真正启动的时刻；blur 后的 hide 略微前移。
   */
  readonly start: number;
  /** `start` 时 inset 的速度，px/s（只有打断上一次 transition 时非 0）。 */
  readonly velocity: number;
  /** false 表示 inset 在 `start` 处跳变（键盘仍在上时换键盘）。 */
  readonly animated: boolean;
  /** true 表示这是 guide 推断、尚未被 visualViewport 确认的 transition。 */
  readonly predicted: boolean;
  /**
   * 键盘移动所用的缓动滑线；null 表示跳变。surface 从 `start` 起播放它。
   */
  readonly curve: KeyboardCurve | null;
}

/** guide 的无时钟内核：输入自带时间。 */
export interface KeyboardModel {
  /** 键盘静止（或正在前往）的 inset，CSS px。 */
  readonly inset: number;
  /** 最新 transition。 */
  readonly transition: KeyboardTransition;
  /** `time` 时呈现的 inset，CSS px。 */
  presentation(time: number): number;
  /** `time` 时呈现的 inset 速度，px/s。 */
  velocity(time: number): number;
  /** visualViewport 在 `time` 上报了 inset（未知时 null）。返回它启动的 transition。 */
  report(inset: number | null, time: number): KeyboardTransition | null;
  /** 会唤出键盘的控件失去焦点、且新焦点不唤出键盘。 */
  blurred(time: number): KeyboardTransition | null;
  /** 会唤出键盘的控件获得焦点。 */
  focused(time: number): KeyboardTransition | null;
  /** 在推断 transition 应当结束后对照 viewport，不一致则改为 viewport 的结果。 */
  verify(inset: number | null, time: number): KeyboardTransition | null;
}

const EPSILON = 0.5;

// --- motion/android/keyboard.ts 的实测常量（Chromium 158 + Gboard, Android 15） --
const androidKeyboard = {
  showMs: 267,
  showCurve: [0.1, 0, 0, 1] as const,
  showReportLagMs: 25,
  hideMs: 167,
  hideCurve: [0.3, 0.1, 0.2, 0.9] as const,
  hideAfterBlurMs: 16,
  hideReportLagMs: 33,
};

type BezierPoints = readonly [number, number, number, number];

/**
 * CSS `cubic-bezier()` 定义的时序函数（time progress → eased progress）。
 * 与官方 `motion/bezier.ts` 同一算法：牛顿迭代 + 二分回退。
 */
function cubicBezier([x1, y1, x2, y2]: BezierPoints): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  const solveT = (x: number): number => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const error = sampleX(t) - x;
      if (Math.abs(error) < 1e-7) {
        return t;
      }
      const slope = slopeX(t);
      if (Math.abs(slope) < 1e-6) {
        break;
      }
      t -= error / slope;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 60; i++) {
      const value = sampleX(t);
      if (Math.abs(value - x) < 1e-7) {
        break;
      }
      if (value < x) {
        lo = t;
      } else {
        hi = t;
      }
      t = (lo + hi) / 2;
    }
    return t;
  };
  return x => (x <= 0 ? 0 : x >= 1 ? 1 : sampleY(solveT(x)));
}

/** transition 起点后 `t` 秒时的 inset 与速度。 */
interface InsetCurve {
  value(t: number): number;
  velocity(t: number): number;
}

/**
 * 创建 guide 的内核。测试可用显式时间驱动；window 的 guide 喂入真实事件。
 *
 * - Show：从上报起，回拨 `showReportLagMs`，在 `showCurve` 上播放 `showMs`，
 *   落在 Gboard 滑动当前所在位置。先出现的更小上报（附件栏）作为 prediction
 *   升到上一次键盘高度，再由键盘上报确认。
 * - Hide：blur 后 `hideAfterBlurMs` 起播（prediction）；没人预测时（Back）从
 *   Chrome 上报起回拨 `hideReportLagMs`。
 * - 键盘仍在上时换键盘（change）：立即布局。
 */
export function createKeyboardModel(initialInset = 0): KeyboardModel {
  let transition: KeyboardTransition = {
    kind: 'change',
    from: initialInset,
    to: initialInset,
    start: -Infinity,
    velocity: 0,
    animated: false,
    predicted: false,
    curve: null,
  };
  // 起点以来的 inset 曲线（秒）。
  let curve: InsetCurve | null = null;

  const easedCurve = (from: number, to: number, slide: KeyboardCurve): InsetCurve => {
    const span = slide.durationMs / 1000;
    const ease = cubicBezier(slide.points);
    const value = (t: number) => from + (to - from) * ease(Math.min(1, Math.max(0, t / span)));
    return {
      value,
      velocity: (t: number) => {
        if (t >= span) {
          return 0;
        }
        const a = Math.max(0, t - 0.001);
        const b = Math.min(span, t + 0.001);
        return (value(b) - value(a)) / (b - a);
      },
    };
  };

  const showSlide: KeyboardCurve = {
    durationMs: androidKeyboard.showMs,
    points: androidKeyboard.showCurve,
  };
  const hideSlide: KeyboardCurve = {
    durationMs: androidKeyboard.hideMs,
    points: androidKeyboard.hideCurve,
  };

  const lengthOf = (): number => (transition.curve != null ? transition.curve.durationMs : 0);
  // 上一次在上的键盘高度，供掉头回来的 hide 使用。
  let shownInset = initialInset;

  const presentation = (time: number): number => {
    if (time < transition.start) {
      return transition.from;
    }
    if (curve == null || time >= transition.start + lengthOf()) {
      return transition.to;
    }
    return curve.value((time - transition.start) / 1000);
  };

  const velocity = (time: number): number => {
    if (time <= transition.start) {
      return transition.velocity;
    }
    if (curve == null || time >= transition.start + lengthOf()) {
      return 0;
    }
    return curve.velocity((time - transition.start) / 1000);
  };

  const begin = (
    kind: KeyboardTransitionKind,
    to: number,
    start: number,
    {animated = true, predicted = false} = {},
  ): KeyboardTransition => {
    // 不把 transition 定在它所打断的那一次之前。
    const at = Math.max(start, transition.start);
    const from = presentation(at);
    const v = animated ? velocity(at) : 0;
    const slide = animated ? (to > from ? showSlide : hideSlide) : null;
    transition = {
      kind,
      from,
      to,
      start: at,
      velocity: v,
      animated,
      predicted,
      curve: slide,
    };
    curve = slide != null && Math.abs(to - from) + Math.abs(v) > 0 ? easedCurve(from, to, slide) : null;
    if (to > EPSILON) {
      shownInset = to;
    }
    return transition;
  };

  const confirm = (): null => {
    if (transition.predicted) {
      transition = {...transition, predicted: false};
    }
    return null;
  };

  return {
    get inset() {
      return transition.to;
    },
    get transition() {
      return transition;
    },
    presentation,
    velocity,
    report(inset, time) {
      if (inset == null) {
        return null;
      }
      const target = transition.to;
      if (Math.abs(inset - target) < EPSILON) {
        return confirm();
      }
      if (inset <= EPSILON) {
        // 没人预测的 hide（Back）：Chrome 在 Gboard 开始下降后立刻上报。
        return begin('hide', 0, time - androidKeyboard.hideReportLagMs);
      }
      if (target <= EPSILON) {
        // Chrome 在 Gboard 启动后立刻上报 show；回拨以接上滑动当前位置。
        // 更小的首次上报是附件栏，升到上一次键盘高度并等确认。
        const predicted = shownInset > inset + EPSILON;
        return begin('show', predicted ? shownInset : inset, time - androidKeyboard.showReportLagMs, {
          predicted,
        });
      }
      return begin('change', inset, time, {animated: false});
    },
    blurred(time) {
      if (transition.to <= EPSILON) {
        return null;
      }
      return begin('hide', 0, time + androidKeyboard.hideAfterBlurMs, {predicted: true});
    },
    focused(time) {
      if (transition.kind !== 'hide' || !transition.predicted) {
        return null;
      }
      // 键盘落下前焦点回来：掉头回到上一次高度。
      return begin('show', shownInset, Math.max(time, transition.start), {predicted: true});
    },
    verify(inset, time) {
      if (!transition.predicted || inset == null || time < transition.start + lengthOf()) {
        return null;
      }
      if (Math.abs(inset - transition.to) < EPSILON) {
        return confirm();
      }
      return begin(inset > transition.to ? 'show' : 'hide', inset, time);
    },
  };
}
