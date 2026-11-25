// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/wheelSegmenter.ts`（376 行，
// 逐行等价）。

/**
 * @file wheelSegmenter.ts
 * @input A wheel stream's deltas along one axis, with their event times
 * @output Exports WheelSegmenter and isBunched. WheelSegmenter splits the
 *   stream into gestures and reads a trackpad's lift (the onset of momentum).
 *   It keeps a trackpad's late or merged glide wheels in their flick.
 * @position Read by useGestureHost.ts's wheel input: the web reports no
 *   trackpad contact or phase, so both are inferred.
 */

export type WheelBoundary = 'first' | 'idle' | 'reversal' | 'jump' | 'gap';
export type WheelPhase = 'finger' | 'momentum';

export interface WheelSegment {
  /** Why this event starts a new gesture, or null when it continues one. */
  readonly boundary: WheelBoundary | null;
  readonly phase: WheelPhase;
  /** The gesture's number, counting from 1. */
  readonly gesture: number;
  /** This event is where the fingers lifted (momentum begins with it). */
  readonly liftNow: boolean;
  /** This event shrank, so it may be momentum: hold it until known. */
  readonly decaying: boolean;
  /** This event came so soon after the one before that it is a merge. */
  readonly bunched: boolean;
  /** The signed travel of the late wheel before this one. */
  readonly carried: number;
}

/** Momentum arrives at frame rate: a pause this long ends it. */
const MOMENTUM_GAP_MS = 50;
/** A wheel this close to the one before, ms, is one stall's merge. */
const BUNCHED_MS = 1.5;
/** Shrinking deltas in a row before the lift is read. */
const LIFT_RUN = 4;
/** And how much of its size the run has lost by then. */
const LIFT_DECAY = 0.8;
/** How near a wheel must lie to a sum of the glide's next steps, px. */
const FIT_PX = 1;
/** Or as a share of that sum, when the share is larger. */
const FIT_SHARE = 0.25;
/** The most glide steps one wheel is read as carrying. */
const MAX_STEPS = 64;
/** How near a late or rising wheel must lie to the glide's sum, as a share. */
const LATE_FIT_SHARE = 0.15;
/** How far a wheel may grow past the last unbunched one and still be the glide, px. */
const RISE_PX = 0.5;
/** A stream's frame interval until it shows its own, ms. */
const FRAME_MS = 16;
/** The longest frame interval a trackpad reports at: 60 Hz, ms. */
const SLOWEST_FRAME_MS = 1000 / 60;
/** The intervals that set a gesture's frame before its window applies. */
const FIRST_PACES = 3;

/**
 * Whether a wheel `intervalMs` after the one before is one stall's merge, not
 * a frame.
 */
export function isBunched(intervalMs: number): boolean {
  return intervalMs <= BUNCHED_MS;
}

/**
 * A trackpad gesture has a finger phase and, after a fling, a momentum phase.
 */
export class WheelSegmenter {
  gesture = 0;
  phase: WheelPhase = 'finger';
  private last = -Infinity;
  private previous = 0;
  private sign = 0;
  private count = 0;
  private run = 0;
  private runStart = 0;
  /** The decay's step-to-step ratio, from the last two one-step wheels. */
  private ratio = 1;
  /** The gesture's last on-pace intervals, ms: their median is its frame. */
  private paces: number[] = [];
  /** The intervals in a row that came slower than the frame allows, ms. */
  private slower: number[] = [];
  /** When the gesture's last wheel within two frames of the one before came. */
  private onPace = -Infinity;
  /** The gesture's last wheel that was not bunched, px. */
  private paced = 0;
  /** A wheel joined the glide late: a later one that grows is the fingers'. */
  private resumed = false;
  /** The signed travel of the last wheel that joined the glide late. */
  private joined = 0;

  /**
   * Reads one wheel. `continuous` is whether it carries a trackpad's signature.
   */
  push(
    time: number,
    delta: number,
    idleMs: number,
    continuous = false,
  ): WheelSegment {
    const size = Math.abs(delta);
    const sign = Math.sign(delta);
    const gap = time - this.last;
    const bunched = this.count > 0 && isBunched(gap);
    const frame = this.frameMs();
    let boundary: WheelBoundary | null = null;
    let carriedSteps: number | null = null;
    if (this.count === 0) {
      boundary = this.gesture === 0 ? 'first' : 'idle';
    } else if (this.phase === 'finger' && gap >= idleMs) {
      boundary = 'idle';
    } else if (this.phase === 'momentum') {
      // A late wheel carries the steps of its whole stall, which began at the
      // last wheel that came on pace.
      const frames = Math.round((time - this.onPace) / frame);
      const late = gap >= MOMENTUM_GAP_MS;
      const rises = !bunched && size >= 2 && size > this.previous * 1.3 + 0.5;
      if (sign !== 0 && this.sign !== 0 && sign !== this.sign) {
        boundary = 'reversal';
      } else if (late || rises) {
        // A wheel that rises on pace is the fingers'. One that rises after a
        // skipped frame may carry the frames its stall held.
        if (continuous && sign === this.sign && (late || gap >= 1.5 * frame)) {
          carriedSteps = this.glideSteps(
            size,
            Math.max(1, frames),
            LATE_FIT_SHARE,
          );
        }
        if (carriedSteps == null) {
          boundary = late ? 'gap' : 'jump';
        }
      } else if (
        continuous &&
        this.resumed &&
        !bunched &&
        size > FIT_PX &&
        size > this.paced + RISE_PX
      ) {
        // A glide only falls, so after a late wheel one that grows is the
        // fingers'. A whole-pixel glide repeats a step as it slows.
        boundary = 'jump';
      }
    }
    if (carriedSteps == null && boundary == null && bunched && continuous) {
      if (this.phase === 'momentum') {
        carriedSteps = this.glideSteps(size, MAX_STEPS);
      } else if (this.run > 0) {
        // In a shrinking run, the decay reads a merge only where it explains
        // the merge better than steady steps do.
        const decay = this.glideSteps(size, MAX_STEPS);
        if (
          decay != null &&
          decay > 1 &&
          Math.abs(size - this.glideSum(decay)) < this.steadyOff(size)
        ) {
          carriedSteps = decay;
        }
      }
    }
    // A bunched wheel carries the steps of the frames it merged.
    const steps =
      carriedSteps ??
      (boundary == null && bunched && this.previous > 0
        ? Math.max(1, Math.round(size / this.previous))
        : 1);
    // On the decay, a wheel of several steps ends at the decay's own step.
    const onDecay = carriedSteps != null && carriedSteps > 1;
    // A bunched wheel is read by its last step, as the decay goes on from it.
    const step = onDecay ? this.previous * this.ratio ** steps : size / steps;
    if (boundary != null) {
      this.gesture += 1;
      this.phase = 'finger';
      this.count = 0;
      this.run = 0;
      this.ratio = 1;
      this.resumed = false;
      this.paces = [];
      this.slower = [];
    }
    // The late wheel was the fingers' when the next one grows.
    const carried = boundary === 'jump' ? this.joined : 0;
    const joinedLate = boundary == null && carriedSteps != null && !bunched;
    if (joinedLate) {
      this.resumed = true;
    }
    // A wheel merged with the late one is the same dispatch: it adds to it.
    this.joined = joinedLate
      ? delta
      : bunched && boundary == null && this.joined !== 0
        ? this.joined + delta
        : 0;
    if (!bunched) {
      this.paced = size;
    }
    let liftNow = false;
    let decaying = false;
    if (this.phase === 'finger' && this.count >= 3 && size > 0) {
      decaying = onDecay
        ? this.ratio <= 0.995
        : step <= this.previous * 0.995 && step >= this.previous * 0.5;
      if (decaying) {
        if (this.run === 0) {
          this.runStart = this.previous;
        }
        this.run += 1;
      } else {
        this.run = 0;
      }
      if (this.run >= LIFT_RUN && step <= this.runStart * LIFT_DECAY) {
        this.phase = 'momentum';
        liftNow = true;
      }
    }
    if (steps === 1 && this.count > 0 && this.previous > 0 && step > 0) {
      this.ratio = Math.min(1, Math.max(0.5, step / this.previous));
    }
    if (!bunched && boundary == null && gap < MOMENTUM_GAP_MS) {
      this.notePace(gap, frame);
    }
    if (boundary != null || (!bunched && gap < 2 * frame)) {
      this.onPace = time;
    }
    this.count += 1;
    this.previous = step;
    if (sign !== 0) {
      this.sign = sign;
    }
    this.last = time;
    return {
      boundary,
      phase: this.phase,
      gesture: this.gesture,
      liftNow,
      decaying: decaying && !liftNow,
      bunched: boundary == null && bunched,
      carried,
    };
  }

  /**
   * Keep an interval for the frame. The gesture's first FIRST_PACES set it.
   */
  private notePace(gap: number, frame: number): void {
    const inWindow = gap >= 0.5 * frame && gap <= 1.5 * frame;
    if (this.paces.length < FIRST_PACES || inWindow) {
      this.paces = [...this.paces.slice(-7), gap];
      this.slower = [];
      return;
    }
    this.slower = gap > 1.5 * frame ? [...this.slower, gap] : [];
    if (this.slower.length >= FIRST_PACES) {
      this.paces = this.slower;
      this.slower = [];
    }
  }

  /**
   * The gesture's frame interval: the median of its last on-pace intervals, or
   * FRAME_MS before it shows one.
   */
  private frameMs(): number {
    if (this.paces.length === 0) {
      return FRAME_MS;
    }
    const sorted = [...this.paces].sort((a, b) => a - b);
    const middle = sorted.length >> 1;
    const median =
      sorted.length % 2 === 1
        ? sorted[middle]!
        : (sorted[middle - 1]! + sorted[middle]!) / 2;
    return Math.min(median, SLOWEST_FRAME_MS);
  }

  /** The sum of the decay's next `count` steps from `previous`. */
  private glideSum(count: number): number {
    let next = this.previous * this.ratio;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      sum += next;
      next *= this.ratio;
    }
    return sum;
  }

  /**
   * How far a merge of `size` lies from whole steps of the run's steady size,
   * or of its last step, whichever lies nearer.
   */
  private steadyOff(size: number): number {
    const steps = [this.runStart, this.previous].filter(step => step > 0);
    if (steps.length === 0) {
      return Number.POSITIVE_INFINITY;
    }
    return Math.min(
      ...steps.map(step =>
        Math.abs(size - Math.max(1, Math.round(size / step)) * step),
      ),
    );
  }

  /**
   * How many of the decay's next steps a trackpad wheel of `size` carries, at
   * most `most`.
   */
  private glideSteps(
    size: number,
    most: number,
    share = FIT_SHARE,
  ): number | null {
    if (this.previous <= 0 || size <= 0) {
      return null;
    }
    let next = this.previous * this.ratio;
    if (size <= next + FIT_PX) {
      return 1;
    }
    let sum = next;
    for (let count = 2; count <= Math.min(most, MAX_STEPS); count++) {
      next *= this.ratio;
      sum += next;
      if (Math.abs(size - sum) <= Math.max(FIT_PX, sum * share)) {
        return count;
      }
    }
    return null;
  }

  /** The gesture ended on its own (its timer): the next event starts one. */
  end(): void {
    this.count = 0;
  }
}
