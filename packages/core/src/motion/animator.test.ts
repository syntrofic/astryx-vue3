// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file animator.test.ts
 * @input motion/animator.ts 的共享运动内核
 * @output 调用时序（落定 / 中途呈现值 / 重定向连续）、set / play / rebase /
 *   atRest、Reduce Motion（instant / 200ms 交叉淡化）、主题 tempo、animatorFor。
 *   大部分用例注入确定性时钟与帧调度（`now` / `requestFrame`），落定用
 *   `vi.waitFor` 的用例覆盖真实 rAF 路径。
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  animatorFor,
  createMotionEngine,
  SETTLE_THRESHOLD,
  type Animator,
  type MotionCurve,
  type MotionHandle,
} from './animator';
import {registerMotionTable, __resetMotionRolesForTest} from './roles';

/** 每条查询各自的匹配结果（jsdom 的 matchMedia 恒为 false）。 */
function stubMatchMedia(matches: {
  reducedMotion?: boolean;
  coarse?: boolean;
}): void {
  window.matchMedia = ((query: string) => ({
    matches:
      (matches.reducedMotion === true &&
        query.includes('prefers-reduced-motion')) ||
      (matches.coarse === true && query.includes('pointer: coarse')),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

const originalMatchMedia = window.matchMedia;

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  __resetMotionRolesForTest();
  document.body.innerHTML = '';
});

function element(): HTMLElement {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

/** 注入确定性时钟的 animator + 手动帧驱动。 */
function driven(): {
  animator: Animator;
  element: HTMLElement;
  flush(ms: number): void;
  now(): number;
} {
  const el = element();
  let time = 0;
  const frames: Array<() => void> = [];
  const animator = createMotionEngine(el, {
    now: () => time,
    requestFrame: callback => {
      frames.push(callback);
      return frames.length;
    },
  });
  return {
    animator,
    element: el,
    now: () => time,
    flush(ms: number) {
      time += ms;
      const pending = frames.splice(0);
      for (const callback of pending) {
        callback();
      }
    },
  };
}

/** 一帧一帧推进直到 handle 落定（或超过上限）。 */
async function settle(
  driver: ReturnType<typeof driven>,
  handle: MotionHandle,
  stepMs = 16,
  maxFrames = 400,
): Promise<boolean> {
  let done: boolean | undefined;
  void handle.finished.then(value => {
    done = value;
  });
  for (let i = 0; i < maxFrames; i++) {
    driver.flush(stepMs);
    await Promise.resolve();
    if (done !== undefined) {
      return done;
    }
  }
  throw new Error('handle did not settle');
}

describe('createMotionEngine — spring 调用', () => {
  it('从呈现值出发、按闭式解推进、落定在目标值', async () => {
    const driver = driven();
    const {animator, element: el} = driver;
    const handle = animator.animate({y: 100}, {
      spring: {duration: 0.3, bounce: 0},
    });
    expect(animator.get('y')).toBe(0);
    driver.flush(16);
    const midway = animator.get('y');
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(100);
    expect(el.style.translate).toMatch(/px/);
    expect(await settle(driver, handle)).toBe(true);
    expect(animator.get('y')).toBe(100);
    expect(el.style.translate).toBe('0px 100px');
  });

  it('真实 rAF 下也能落定（vi.waitFor）', async () => {
    const el = element();
    const animator = createMotionEngine(el);
    const handle = animator.animate({y: 40}, {
      spring: {duration: 0.12, bounce: 0},
    });
    expect(animator.get('y')).toBeLessThan(5);
    await vi.waitFor(() => expect(el.style.translate).toMatch(/px/));
    await handle.finished;
    expect(animator.get('y')).toBe(40);
  });

  it('stop() 让 finished 解析为 false 并冻结在呈现值', async () => {
    const driver = driven();
    const {animator} = driver;
    const handle = animator.animate({x: 50}, {
      spring: {duration: 0.2, bounce: 0},
    });
    driver.flush(24);
    const frozen = animator.get('x');
    animator.stop(['x']);
    expect(await handle.finished).toBe(false);
    expect(animator.get('x')).toBe(frozen);
  });

  it('速度初值参与曲线（松手速度）', () => {
    const driver = driven();
    const {animator} = driver;
    animator.animate(
      {x: 100},
      {spring: {duration: 0.5, bounce: 0}, velocity: {x: 500}},
    );
    expect(animator.getVelocity('x')).toBe(500);
    driver.flush(16);
    expect(animator.getVelocity('x')).toBeGreaterThan(200);
  });

  it('retarget 从呈现值继续（不跳变），并用同一句柄落定', async () => {
    const driver = driven();
    const {animator} = driver;
    const handle = animator.animate({y: 100}, {
      spring: {duration: 0.3, bounce: 0},
    });
    driver.flush(48);
    const before = animator.get('y');
    handle.retarget({y: 0});
    expect(animator.get('y')).toBeCloseTo(before, 1);
    expect(await settle(driver, handle)).toBe(true);
    expect(animator.get('y')).toBe(0);
  });
});

describe('createMotionEngine — set / play / rebase / atRest', () => {
  it('set 立即写值并结束该属性的动画', () => {
    const driver = driven();
    const {animator, element: el} = driver;
    animator.animate({y: 200}, {spring: {duration: 0.4, bounce: 0}});
    animator.set({y: 30});
    expect(animator.get('y')).toBe(30);
    expect(el.style.translate).toBe('0px 30px');
  });

  it('play 播放任意闭式曲线：起点/落点/曲线可读', async () => {
    const driver = driven();
    const {animator} = driver;
    const curve: MotionCurve = {
      duration: 0.1,
      at: t => 10 * (t / 0.1),
      velocity: () => 100,
    };
    const handle = animator.play({y: curve});
    expect(handle.properties).toEqual(['y']);
    expect(handle.curve('y')).toBe(curve);
    expect(await settle(driver, handle)).toBe(true);
    expect(animator.get('y')).toBe(10);
  });

  it('rebase 整体平移运行中的曲线（布局位移不改变屏幕位置）', async () => {
    const driver = driven();
    const {animator} = driver;
    const handle = animator.animate({y: 100}, {
      spring: {duration: 0.3, bounce: 0},
    });
    driver.flush(48);
    const before = animator.get('y');
    animator.rebase({y: -40});
    expect(animator.get('y')).toBeCloseTo(before - 40, 6);
    expect(await settle(driver, handle)).toBe(true);
    expect(animator.get('y')).toBe(60);
  });

  it('atRest 等所有曲线落定', async () => {
    const driver = driven();
    const {animator} = driver;
    const handle = animator.animate({scale: 1.5}, {
      spring: {duration: 0.15, bounce: 0},
    });
    expect(animator.get('scaleX')).toBe(1);
    let atRestResolved = false;
    void animator.atRest(['scale']).then(() => {
      atRestResolved = true;
    });
    for (let i = 0; i < 100 && !atRestResolved; i++) {
      driver.flush(16);
      await Promise.resolve();
    }
    expect(atRestResolved).toBe(true);
    expect(animator.get('scale')).toBe(1.5);
    await handle.finished;
  });

  it('animatorFor 对同一元素返回同一个实例', () => {
    const el = element();
    expect(animatorFor(el)).toBe(animatorFor(el));
  });
});

describe('Reduce Motion 政策', () => {
  it('off：正常弹', () => {
    stubMatchMedia({});
    const animator = createMotionEngine(element());
    expect(animator.reducedMotion()).toBe('off');
  });

  it('instant（细指针）：调用立即落位并解析 true', async () => {
    stubMatchMedia({reducedMotion: true});
    const driver = driven();
    const {animator} = driver;
    const handle = animator.animate({x: 120, opacity: 0.5}, {
      spring: {duration: 0.3, bounce: 0},
    });
    expect(animator.get('x')).toBe(120);
    expect(animator.get('opacity')).toBe(0.5);
    expect(await handle.finished).toBe(true);
  });

  it('crossfade（粗指针）：先淡出，透明时落位，再淡入', async () => {
    stubMatchMedia({reducedMotion: true, coarse: true});
    const driver = driven();
    const {animator} = driver;
    expect(animator.reducedMotion()).toBe('crossfade');
    const handle = animator.animate({x: 80}, {
      spring: {duration: 0.3, bounce: 0},
    });
    expect(animator.get('x')).toBe(0);
    driver.flush(40);
    expect(animator.get('opacity')).toBeLessThan(1);
    expect(animator.get('x')).toBe(0);
    // 中点（100ms）：落位，透明度从 0 开始回来。
    driver.flush(70);
    expect(animator.get('x')).toBe(80);
    // 200ms 之后淡入完成。
    let finished = false;
    void handle.finished.then(value => {
      finished = value;
    });
    for (let i = 0; i < 40 && !finished; i++) {
      driver.flush(16);
      await Promise.resolve();
    }
    expect(finished).toBe(true);
    expect(animator.get('opacity')).toBe(1);
    expect(animator.get('x')).toBe(80);
  });

  it('touchRelease 在细指针上也交叉淡化', () => {
    stubMatchMedia({reducedMotion: true});
    const animator = createMotionEngine(element());
    expect(animator.reducedMotion()).toBe('instant');
    expect(animator.reducedMotion({touchRelease: true})).toBe('crossfade');
  });

  it('主题标记 data-astryx-reduced-motion 也算降级', () => {
    stubMatchMedia({});
    const root = document.createElement('div');
    root.setAttribute('data-astryx-reduced-motion', '');
    const el = document.createElement('div');
    root.appendChild(el);
    document.body.appendChild(root);
    const animator: Animator = createMotionEngine(el);
    expect(animator.reducedMotion()).toBe('instant');
  });

  it('crossfadeAs entrance：先落位再淡入', async () => {
    stubMatchMedia({reducedMotion: true, coarse: true});
    const driver = driven();
    const {animator} = driver;
    const handle = animator.animate(
      {y: 40},
      {spring: {duration: 0.3, bounce: 0}},
      {crossfadeAs: 'entrance'},
    );
    expect(animator.get('y')).toBe(40);
    expect(animator.get('opacity')).toBe(0);
    for (let i = 0; i < 30; i++) {
      driver.flush(16);
    }
    expect(await handle.finished).toBe(true);
    expect(animator.get('opacity')).toBe(1);
  });
});

describe('主题 tempo', () => {
  it('spring 角色的落定时长按 tempo 变长', () => {
    const table = {settle: {duration: 0.3, bounce: 0} as const};
    registerMotionTable('animatorTempo', table, {roles: ['settle']});
    const normal = element();
    const slow = document.createElement('div');
    slow.style.setProperty('--_astryx-motion-tempo', '2');
    document.body.appendChild(slow);
    const fastHandle = createMotionEngine(normal).animate(
      {y: 10},
      {spring: table.settle},
    );
    const slowHandle = createMotionEngine(slow).animate(
      {y: 10},
      {spring: table.settle},
    );
    const fastCurve = fastHandle.curve('y') as MotionCurve;
    const slowCurve = slowHandle.curve('y') as MotionCurve;
    expect(slowCurve.duration).toBeGreaterThan(fastCurve.duration * 1.5);
  });
});

describe('SETTLE_THRESHOLD', () => {
  it('按属性给出落定阈值', () => {
    expect(SETTLE_THRESHOLD.x).toBe(0.05);
    expect(SETTLE_THRESHOLD.opacity).toBe(0.001);
    expect(SETTLE_THRESHOLD.scaleX).toBe(0.0001);
  });
});

describe('Web Animations 合成器路径', () => {
  interface FakeAnimationRecord {
    keyframes: Keyframe[];
    options: KeyframeAnimationOptions;
    cancelled: boolean;
    settle(): void;
  }

  let records: FakeAnimationRecord[] = [];
  const originalAnimate = Element.prototype.animate;
  let originalKeyframeEffect: unknown;

  beforeEach(() => {
    records = [];
    originalKeyframeEffect = (globalThis as {KeyframeEffect?: unknown})
      .KeyframeEffect;
    (globalThis as {KeyframeEffect?: unknown}).KeyframeEffect = class {};
    Element.prototype.animate = function (
      this: Element,
      keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
      options?: number | KeyframeAnimationOptions,
    ): Animation {
      let resolveFn: (value: Animation) => void = () => {};
      let rejectFn: (reason?: unknown) => void = () => {};
      const finished = new Promise<Animation>((resolve, reject) => {
        resolveFn = resolve;
        rejectFn = reject;
      });
      const record: FakeAnimationRecord = {
        keyframes: keyframes as Keyframe[],
        options: (options ?? {}) as KeyframeAnimationOptions,
        cancelled: false,
        settle: () => resolveFn(animation),
      };
      records.push(record);
      const animation = {
        finished,
        startTime: 0,
        effect: {},
        cancel: () => {
          record.cancelled = true;
          rejectFn(new Error('cancelled'));
        },
      } as unknown as Animation;
      return animation;
    } as typeof Element.prototype.animate;
  });

  afterEach(() => {
    Element.prototype.animate = originalAnimate;
    if (originalKeyframeEffect === undefined) {
      delete (globalThis as {KeyframeEffect?: unknown}).KeyframeEffect;
    } else {
      (globalThis as {KeyframeEffect?: unknown}).KeyframeEffect =
        originalKeyframeEffect;
    }
  });

  function waapiEngine(): {
    animator: Animator;
    element: HTMLElement;
    advance(ms: number): void;
  } {
    const el = element();
    let time = 0;
    const animator = createMotionEngine(el, {waapi: true, now: () => time});
    return {
      animator,
      element: el,
      advance: (ms: number) => {
        time += ms;
      },
    };
  }

  it('animate 把曲线烘焙成 translate 关键帧交给合成器', async () => {
    const {animator, element: el, advance} = waapiEngine();
    const handle = animator.animate({y: 100}, {
      spring: {duration: 0.3, bounce: 0},
    });
    expect(records.length).toBe(1);
    const record = records[0] as FakeAnimationRecord;
    expect(record.options.easing).toBe('linear');
    expect(record.options.fill).toBe('forwards');
    expect((record.options.duration as number) | 0).toBeGreaterThan(0);
    const first = record.keyframes[0] as Keyframe;
    const last = record.keyframes[record.keyframes.length - 1] as Keyframe;
    expect(first.translate).toBe('0px 0px');
    expect(last.translate).toBe('0px 100px');
    expect(last.offset).toBe(1);
    // 中途呈现值是解析的，不依赖帧。
    advance(90);
    expect(animator.get('y')).toBeGreaterThan(0);
    expect(animator.get('y')).toBeLessThan(100);
    // 合成器结束 → 内联终值写回、句柄落定。
    advance(1000);
    record.settle();
    expect(await handle.finished).toBe(true);
    expect(el.style.translate).toBe('0px 100px');
    expect(animator.get('y')).toBe(100);
  });

  it('play 的 opacity 用 opacity 关键帧', () => {
    const {animator} = waapiEngine();
    animator.play({
      opacity: {
        duration: 0.2,
        at: t => 1 - t / 0.2,
        velocity: () => -5,
      },
    });
    const record = records[0] as FakeAnimationRecord;
    expect((record.keyframes[0] as Keyframe).opacity).toBe('1');
    expect(
      (record.keyframes[record.keyframes.length - 1] as Keyframe).opacity,
    ).toBe('0');
  });

  it('被打断（set/重定向）时取消合成器动画并切回 rAF', async () => {
    const {animator, element: el} = waapiEngine();
    animator.animate({y: 100}, {spring: {duration: 0.3, bounce: 0}});
    expect(records.length).toBe(1);
    animator.set({y: 25});
    expect((records[0] as FakeAnimationRecord).cancelled).toBe(true);
    expect(animator.get('y')).toBe(25);
    expect(el.style.translate).toBe('0px 25px');
  });

  it('rebase 取消动画并由 rAF 继续（屏幕不跳）', () => {
    const {animator, advance} = waapiEngine();
    const handle = animator.animate({y: 100}, {
      spring: {duration: 0.3, bounce: 0},
    });
    advance(50);
    const before = animator.get('y');
    animator.rebase({y: -10});
    expect((records[0] as FakeAnimationRecord).cancelled).toBe(true);
    expect(animator.get('y')).toBeCloseTo(before - 10, 2);
    animator.stop();
    void handle.finished.then(() => undefined);
  });
});
