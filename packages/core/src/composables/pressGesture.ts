// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/pressGesture.ts

/**
 * @file pressGesture.ts
 * @output pressGestureStep / idlePressGesture / PRESS_* 常量 / PressGesture /
 *   PressPhase / PressPaint / PressEvent / PressStep
 * @position 触摸按压模型的纯状态机（不读 DOM、不读时钟），由
 *   pressFeedback.ts 驱动；官方同名测试无需浏览器即可覆盖全部契约。
 *
 * 官方语义：原生列表把按下延迟 0.15s、被滚动夺走手势后本次手势不再恢复、只在
 * 释放时淡出。coarse pointer 下 CSS `:active` 不可靠（iOS 会立即且持续绘制到
 * 滚动里），因此由该状态机拥有按下绘制。
 *
 * 语义差异（Vue ↔ React）：
 * - 官方 `PRESS_FADE_MS` 从主题令牌 `durationDefaults['--duration-exit']`
 *   （解析后为 `var(--duration-fast)`）读取，即 175ms。Vue 版常量取同一默认值
 *   175；控制器 `pressFadeMs()` 在运行时读元素上的 `--duration-exit` 计算值，
 *   主题覆盖依然生效。
 * - 其余常量、状态迁移、事件与 step 形状逐行一致。
 */

/**
 * 手指要停留多久表面才「相信」这是按压。UIKit 的
 * `UIScrollView.delaysContentTouches` 用 0.15s：一次 flick 会被滚动容器在约
 * 30ms 时夺走，落在该窗口内，所以 flick 什么都不画。
 */
export const PRESS_ONSET_MS = 150;

/** 手指移动多少 CSS px 内仍算按压（iOS Safari 自绘滚动器约在 10px 处夺走手势）。 */
export const PRESS_SLOP_PX = 10;

/**
 * 过快的点击把满强度绘制保持多久再淡出。UIKit 滚动视图会把延迟的触摸与释放
 * 一起转发，于是常见交互在最常见的情况下也会有反馈。
 */
export const PRESS_FLASH_MS = 100;

/**
 * 没有主题设置 `--duration-exit` 时释放淡出的时长（即该令牌默认
 * `var(--duration-fast)` = 175ms）。
 */
export const PRESS_FADE_MS = 175;

/**
 * 滚动器最近移动过多久之内的触摸算「刹车」而不是按压。原生列表上刹车不高亮；
 * 网页上该触摸结束惯性后不会再有 scroll 事件取消按压，因此需要这个窗口。
 */
export const PRESS_SCROLL_BRAKE_MS = 150;

/** 表面应该画什么。`fading` 是释放的退出动画。 */
export type PressPaint = 'none' | 'on' | 'fading';

/**
 * 手势阶段。
 *
 * `dead` 是关键：变成滚动的手势在手指抬起前一直 dead，因此手指停下、或回到
 * 起始控件上都不会再绘制 —— 这是与 `:active` 的本质区别。
 *
 * `buttonHeld` 是鼠标键或空格键的按压：滚动器夺不走，立即绘制，只有释放结束。
 */
export type PressPhase =
  | 'idle'
  | 'armed'
  | 'pressed'
  | 'buttonHeld'
  | 'flash'
  | 'fading'
  | 'dead';

export interface PressGesture {
  readonly phase: PressPhase;
  /** 手指按下的 client 坐标。 */
  readonly originX: number;
  readonly originY: number;
}

export type PressEvent =
  | {
      kind: 'down';
      x: number;
      y: number;
      /**
       * 这次触摸是否等待 {@link PRESS_ONSET_MS} 才绘制（表面位于滚动容器内）。
       * 默认 true。
       */
      delayed?: boolean;
    }
  | {kind: 'buttonDown'}
  | {kind: 'move'; x: number; y: number}
  | {kind: 'up'}
  /** 平台夺走手势：pointercancel、touchcancel、滚动、拖拽。 */
  | {kind: 'cancel'}
  /** {@link PRESS_ONSET_MS} 到时手指仍按着。 */
  | {kind: 'onset'}
  /** 过快点击的 {@link PRESS_FLASH_MS} 到时。 */
  | {kind: 'flashEnd'}
  /** 释放结束：动画结束或计时到且无动画。 */
  | {kind: 'fadeEnd'};

export interface PressStep {
  readonly gesture: PressGesture;
  readonly paint: PressPaint;
  /**
   * 本步希望开启的计时器。`null` 表示「不新开计时器」，不等于「取消正在运行
   * 的计时器」：没有阶段变化而 timer 为 null 的 step 是透传，正在运行的阶段
   * 仍欠其迁移（armed 欠 onset、flash 欠 flashEnd、fading 欠 fadeEnd）。
   * 调用方只在阶段变化时丢弃计时器。
   */
  readonly timer: 'onset' | 'flash' | 'fade' | null;
}

const IDLE: PressGesture = {originX: 0, originY: 0, phase: 'idle'};

/** 手指移动超过该距离就是在滚动，不是按压。 */
function travelled(gesture: PressGesture, x: number, y: number): boolean {
  return Math.hypot(x - gesture.originX, y - gesture.originY) > PRESS_SLOP_PX;
}

function step(
  gesture: PressGesture,
  phase: PressPhase,
  paint: PressPaint,
  timer: PressStep['timer'],
): PressStep {
  return {gesture: {...gesture, phase}, paint, timer};
}

/**
 * 一个事件，一个答案。
 *
 * 调用方拥有 DOM 与时钟，这里两者都不读，因此测试只喂事件就能驱动全部契约。
 */
export function pressGestureStep(
  gesture: PressGesture,
  event: PressEvent,
): PressStep {
  if (event.kind === 'down') {
    // 上方没有滚动容器：没有东西能把这次触摸变成滚动，落下即绘制。
    if (event.delayed === false) {
      return {
        gesture: {originX: event.x, originY: event.y, phase: 'pressed'},
        paint: 'on',
        timer: null,
      };
    }
    // 新触摸总是从 armed（不绘制）开始，无论上次手势如何结束 —— 这也是离开
    // dead 的唯一出口。
    return {
      gesture: {originX: event.x, originY: event.y, phase: 'armed'},
      paint: 'none',
      timer: 'onset',
    };
  }
  if (event.kind === 'buttonDown') {
    // 鼠标键或按键不会变成滚动，无需等待：立即绘制，像桌面上的 `:active`。
    return {
      gesture: {originX: 0, originY: 0, phase: 'buttonHeld'},
      paint: 'on',
      timer: null,
    };
  }

  switch (gesture.phase) {
    case 'armed':
      if (event.kind === 'move') {
        // 移动即滚动。还没绘制过，所以什么都无需移除，手势直接结束。
        return travelled(gesture, event.x, event.y)
          ? step(gesture, 'dead', 'none', null)
          : {gesture, paint: 'none', timer: null};
      }
      // 滚动器在延迟结束前夺走：flick 场景，flick 什么都不画的原因。
      if (event.kind === 'cancel') {
        return step(gesture, 'dead', 'none', null);
      }
      // 手指停留：立即、完整地绘制。
      if (event.kind === 'onset') {
        return step(gesture, 'pressed', 'on', null);
      }
      // 太快，等不到延迟。UIKit 会把按住的触摸与释放一起转发，所以绘制出现在
      // 这里 —— 抬手时。
      if (event.kind === 'up') {
        return step(gesture, 'flash', 'on', 'flash');
      }
      return {gesture, paint: 'none', timer: null};

    case 'pressed':
      if (event.kind === 'move' && !travelled(gesture, event.x, event.y)) {
        // 手抖的按压仍是按压。
        return {gesture, paint: 'on', timer: null};
      }
      // cancel 无过渡地移除绘制（比列表移动早一帧）。
      if (event.kind === 'move' || event.kind === 'cancel') {
        return step(gesture, 'dead', 'none', null);
      }
      // 释放：淡出。
      if (event.kind === 'up') {
        return step(gesture, 'fading', 'fading', 'fade');
      }
      return {gesture, paint: 'on', timer: null};

    case 'buttonHeld':
      // 这里移动不是滚动（鼠标拖出按钮仍保持 `:active` 直到松开），只有释放在
      // 结束按压，并得到与手指释放相同的淡出。
      if (event.kind === 'up') {
        return step(gesture, 'fading', 'fading', 'fade');
      }
      // 平台夺走（开始拖拽、指针取消）：绘制立即消失。
      if (event.kind === 'cancel') {
        return step(gesture, 'dead', 'none', null);
      }
      return {gesture, paint: 'on', timer: null};

    case 'flash':
      // 满强度保持结束：交给长按释放同样的淡出，两条路径的离开方式一致。
      if (event.kind === 'flashEnd') {
        return step(gesture, 'fading', 'fading', 'fade');
      }
      // 手指已经抬起。这里的 cancel 是平台在点击后清理（iOS 在 scrollend 发
      // pointercancel），不能剪掉这次点击应得的反馈。
      return {gesture, paint: 'on', timer: null};

    case 'fading':
      if (event.kind === 'fadeEnd') {
        return {gesture: IDLE, paint: 'none', timer: null};
      }
      return {gesture, paint: 'fading', timer: null};

    case 'dead':
      // 手指抬起才结束被取消的手势；在那之前第二根手指也只是第二根手指。
      // 在这里回到 idle 才能让下一次触摸被听见。
      if (event.kind === 'up') {
        return {gesture: IDLE, paint: 'none', timer: null};
      }
      return {gesture, paint: 'none', timer: null};

    case 'idle':
      // 只有触摸（上面已处理）能开始手势；idle 下的其它事件是杂散计时器或
      // 没有按压可释放的释放。
      return {gesture: IDLE, paint: 'none', timer: null};
  }
}

/** 空闲手势（官方同名导出）。 */
export function idlePressGesture(): PressGesture {
  return IDLE;
}
