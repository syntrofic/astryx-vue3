// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Switch/useSwitchTouch.ts（1135 行）

/**
 * @file useSwitchTouch.ts
 * @input Switch 的部件（手势面 surface、input、拇指、轨道）、值、可交互性、
 *   轨道另一状态（switchFill.ts）、拇指几何（switchTouch.ts）
 * @output `useSwitchTouch`（Vue composable）+ `SwitchTouchController`（可单测）
 * @position Switch 触摸表现的 DOM 半边：按住抬升、拖拽跟手、flip 阈值、弹簧
 *   回弹、轨道颜色交叉淡化驱动；鼠标/笔/触摸都走同一套 press tracker。
 *
 * GestureHost / PressTracker 负责事件、按压时间与滚动仲裁。
 * 动画器只接收控件事件，轨道与拇指的伪元素通过宿主 CSS 属性绘制。
 */

import {onBeforeUnmount, onMounted, watch, type Ref} from 'vue';
import {TOUCH_QUERY, useMediaQuery} from '../../composables';
import {isRtlElement} from '../../composables/gestures/domUtils';
import {getGestureHost} from '../../composables/gestures/useGestureHost';
import {createPressTracker, type ControlEvent, type PressTracker} from '../../composables/gestures/PressTracker';
import {lockSelection} from '../../composables/gestures/selectionLock';
import type {GestureTouch} from '../../composables/gestures/types';
import {PRESSABLE_ATTRIBUTE} from '../../composables/pressFeedback';
import {awaitBrowserClick, clickForLift} from '../../utils/browserClickWait';
import {__resetClickGuardForTest, armClickGuard} from '../../utils/clickGuard';
import {
  createMotionEngine,
  type Animator,
  type MotionCurve,
} from '../../motion/animator';
import {
  solveSpring,
  toSpring,
  type SpringDescription,
} from '../../motion/spring';
import {UIKIT_PAN} from '../../motion/uikit/gestures';
import {registerSwitchTable} from '../../motion/uikit/switch';
import {
  commitOnRelease,
  dragTarget,
  settleTime as maySettleAt,
  startFlip,
  stepFlip,
  switchControl,
  switchTouchGeometry,
  type SwitchFlip,
  type SwitchTouchGeometry,
} from './switchTouch';
import {
  readFillOf,
  sameTrackState,
  trackStateOf,
  type TrackState,
} from './switchFill';

export interface SwitchTouchParts {
  /** 接收触摸：wrapper（input + 轨道都在里面）。 */
  readonly surface: Ref<HTMLElement | null>;
  readonly input: Ref<HTMLInputElement | null>;
  /** 移动的拇指本体。 */
  readonly thumb: Ref<HTMLElement | null>;
  /** 轨道：`::after` 是覆盖自身填充的颜色淡化层。 */
  readonly track: Ref<HTMLElement | null>;
}

export interface SwitchTouchOptions {
  readonly isOn: boolean;
  /** 禁用或 busy 时为 false：不跟踪触摸。 */
  readonly isInteractive: boolean;
  /** 禁用：触摸表现整体关闭；busy 仍挂着（让开始 busy 的那次变化播完）。 */
  readonly isDisabled: boolean;
  /** 轨道盒，px（宽 × 高）：拇指几何的尺度。 */
  readonly trackSize: readonly [number, number];
  /** 拇指圆在两种状态下的默认直径，px。 */
  readonly thumbSize?: {readonly off: number; readonly on: number};
  /** 轨道在另一状态渲染时的 props（theme target + 填充）。 */
  readonly otherTrackProps: object;
  /**
   * 影响部件身份的布局键（如 labelPosition/size）：变化后 Vue 可能重建
   * 包装元素，composable 在 DOM 更新后重新 attach，避免控制器挂在旧节点上。
   */
  readonly layoutKey?: () => unknown;
}

/** 淡化层的颜色，写在轨道上给它的 `::after`。 */
const FADE_FILL = '--_switch-fade-fill';
/** 轨道自填充在按住期间的内联值。 */
const BASE_FILL = 'background-color';
const FADE_OPACITY_VAR = '--astryx-switch-fade-opacity';
const SHADOW_OPACITY_VAR = '--astryx-switch-shadow-opacity';
const FADE_ATTRIBUTE = 'data-switch-fade';
const SHADOW_ATTRIBUTE = 'data-switch-shadow';
const TRAVEL = switchControl.travel;
const TRACKING = switchControl.tracking;
/** 水平位移到多少开始一次按压（pan 的 hysteresis），px。 */
const PAN_HYSTERESIS = UIKIT_PAN.hysteresis.value;
function lockPressedRow(elements: Iterable<Element>, target: EventTarget | null): () => void {
  const held = new Set<Element>();
  for (const element of elements) {
    held.add(element);
    held.add(element.closest(`[${PRESSABLE_ATTRIBUTE}]`) ?? element);
  }
  return lockSelection(held, target);
}

function now(): number {
  return typeof performance === 'undefined' ? Date.now() : performance.now();
}

/** Clears shared click state and the style-injection cache between tests. */
export function __resetSwitchTouchForTest(): void {
  __resetClickGuardForTest();
  injectedDocuments.clear();
}

// ---------------------------------------------------------------------------
// 伪元素动画的回退规则（官方直接在伪元素上播放 WAAPI 动画，无样式表参与）
// ---------------------------------------------------------------------------
const injectedDocuments = new Set<Document>();

function injectMotionStyles(doc: Document): void {
  if (injectedDocuments.has(doc)) return;
  injectedDocuments.add(doc);
  const style = doc.createElement('style');
  style.setAttribute('data-astryx-switch-motion', '');
  style.textContent = [
    /* 无 @layer：无层规则高于主题层，确保伪元素层的动画值生效。 */
    '.astryx-switch[data-switch-fade]::after { opacity: var(--astryx-switch-fade-opacity, 0); }',
    '.astryx-switch-thumb[data-switch-shadow]::after { opacity: var(--astryx-switch-shadow-opacity, 0); }',
  ].join('\n');
  doc.head.appendChild(style);
}

// ---------------------------------------------------------------------------
// 抬升 + 落定的合成曲线（官方 liftThenSettle）
// ---------------------------------------------------------------------------
function liftThenSettle({
  from,
  velocity,
  lifted,
  rest,
  holdSeconds,
  threshold,
  lift,
  settle,
}: {
  from: number;
  velocity: number;
  lifted: number;
  rest: number;
  holdSeconds: number;
  threshold: number;
  lift: SpringDescription;
  settle: SpringDescription;
}): MotionCurve {
  const hold = Math.max(0, holdSeconds);
  const first = solveSpring(toSpring(lift), {from, to: lifted, velocity});
  const second = solveSpring(toSpring(settle), {
    from: first.value(hold),
    to: rest,
    velocity: first.velocity(hold),
  });
  return {
    duration: hold + second.settleTime(threshold),
    at: t => (t < hold ? first.value(t) : second.value(t - hold)),
    velocity: t => (t < hold ? first.velocity(t) : second.velocity(t - hold)),
  };
}

type SwitchPresentation = 'touch' | 'pointer';

interface Elements {
  surface: HTMLElement;
  input: HTMLInputElement;
  thumb: HTMLElement;
  track: HTMLElement;
}

interface Drag {
  /** 手指落下时拇指的偏移。 */
  readonly start: number;
  flip: SwitchFlip;
}

/** 一次按压（tracker 交给控制器的触摸）。 */
/**
 * Switch 的触摸表现：动画、识别器与手势状态。不触发渲染。
 * - 拇指静止位置是 CSS（inset / transform），稳状态无需脚本，RTL 自动镜像。
 *   动画器只写相对该位置的 delta（`translate`）；值改变时在同一 layout
 *   effect 里 rebase，屏幕上不动、速度保留。
 * - 触摸交给 press tracker，从不阻止滚动（`touch-action: pan-y`）；横向拖拽
 *   跟手并 flip，释放提交。纵向拖拽是页面滚动，开关让路。
 * - 轻点 / 按住 / 短拖通过浏览器自己的 click 激活；手指按住时浏览器不发
 *   click，本实现等 300ms 后自己点 input。翻转过的拖拽不等 click，直接点
 *   input，并用共享 click guard 吞掉浏览器迟到的 click。
 * - 按住时拇指长到间隙一半、阴影淡入；释放后回弹（不早于 minimumLiftMs）。
 * - 轨道保留自身填充，淡化层（`::after`）用另一状态的填充色做颜色交叉淡化。
 * - Reduce Motion：不升降/不弹；变化直接落值，拖拽仍跟手。
 * - fine pointer：保持自身外观，同一套 tracking/flip/release 决定值，无动画器。
 */
export class SwitchTouchController {
  private elements: Elements | null = null;
  private geometry: SwitchTouchGeometry;
  private isGeometryMeasured = false;
  private defaultThumb: {readonly off: number; readonly on: number} | null = null;
  private attachedThumb: number | null = null;
  private isOn: boolean;
  private isInteractive = true;
  private isVisuallyOn: boolean;
  private direction = 1;
  private thumb: Animator | null = null;
  private fade: Animator | null = null;
  private shadow: Animator | null = null;
  private liftTime: number | null = null;
  private settleAt: number | null = null;
  private otherTrack: TrackState | null = null;
  private baseHeld = false;
  private baseHold = 0;
  private tracker: PressTracker | null = null;
  private detachers: (() => void)[] = [];
  private pressTime: number | null = null;
  private downOffset = 0;
  private drag: Drag | null = null;
  private lastTravel = 0;
  private isStepping = false;
  private released = false;
  private pendingTravel = false;
  private isTracking = false;
  private presentation: SwitchPresentation = 'touch';
  private endBrowserClickWait: (() => void) | null = null;
  private reconcileTimer: ReturnType<typeof setTimeout> | null = null;
  /** 测试/诊断：当前是否已挂载。 */
  get isAttached(): boolean {
    return this.elements != null;
  }

  constructor(isOn: boolean, geometry: SwitchTouchGeometry) {
    this.isOn = isOn;
    this.isVisuallyOn = isOn;
    this.geometry = geometry;
  }

  attach(elements: Elements, presentation: SwitchPresentation): void {
    this.detach();
    this.elements = elements;
    this.presentation = presentation;
    // 盒子在第一次按压时才读：mount 时读会让页面上每个开关都强制一次 layout。
    this.isGeometryMeasured = false;
    this.direction = isRtlElement(elements.surface) ? -1 : 1;
    this.isVisuallyOn = this.isOn;
    if (presentation === 'pointer') {
      this.detachers = this.attachPassive(elements);
      return;
    }
    // 主题为当前状态设置的拇指尺寸（私有变量），只读样式、不读布局。
    const themed = /^\s*(\d*\.?\d+)px\s*$/.exec(
      getComputedStyle(elements.thumb).getPropertyValue('--_switch-thumb-width'),
    );
    this.attachedThumb = themed ? Number(themed[1]) : null;
    injectMotionStyles(elements.surface.ownerDocument);
    this.thumb = createMotionEngine(elements.thumb);
    this.fade = createMotionEngine(elements.track, {
      cssProperties: {opacity: FADE_OPACITY_VAR},
    });
    this.shadow = createMotionEngine(elements.thumb, {
      cssProperties: {opacity: SHADOW_OPACITY_VAR},
    });
    this.fade.set({opacity: 0});
    this.shadow.set({opacity: 0});
    this.paintFade();
    this.detachers = this.attachPassive(elements);
  }

  /**
   * Passive press tracking：UIControl 的 tracking，从不阻止滚动。按下即开始
   * （滚动容器内等内容延迟）；每次移动 step flip 规则；释放提交。
   */
  private attachPassive(elements: Elements): (() => void)[] {
    const {surface} = elements;
    const host = getGestureHost(surface.ownerDocument);
    const tracker = createPressTracker({
      view: surface,
      getBounds: () => surface.getBoundingClientRect(),
      isEnabled: () => this.isInteractive,
      isBraking: () => host.isScrollBraking(surface),
      selectionLock: lockPressedRow,
      holdsContextMenu: () => this.pressTime != null,
      onControlEvent: (event, touch) => this.onControlEvent(event, touch),
      onHighlightChange: isHighlighted => {
        if (isHighlighted && this.isTracking && this.pressTime == null) {
          this.pressBegan(now());
        }
      },
    });
    this.tracker = tracker;
    return [host.attachConsumer(surface, tracker), () => tracker.dispose()];
  }

  /** 撤销一切：监听、定时器、动画与内联样式。 */
  detach(): void {
    for (const detach of this.detachers) detach();
    this.detachers = [];
    this.tracker = null;
    this.clearTimers();
    for (const animator of [this.thumb, this.fade, this.shadow]) {
      animator?.dispose();
    }
    const elements = this.elements;
    if (elements != null) {
      for (const property of ['translate', 'scale', 'opacity']) {
        elements.thumb.style.removeProperty(property);
      }
      elements.track.style.removeProperty(FADE_FILL);
      elements.track.style.removeProperty(BASE_FILL);
      elements.track.style.removeProperty(FADE_OPACITY_VAR);
      elements.track.removeAttribute(FADE_ATTRIBUTE);
      elements.thumb.style.removeProperty(SHADOW_OPACITY_VAR);
      elements.thumb.removeAttribute(SHADOW_ATTRIBUTE);
    }
    this.baseHeld = false;
    this.baseHold++;
    this.thumb = this.fade = this.shadow = null;
    this.liftTime = null;
    this.elements = null;
    this.pressTime = null;
    this.drag = null;
    this.isTracking = false;
  }

  setInteractive(isInteractive: boolean): void {
    if (this.isInteractive === isInteractive) return;
    this.isInteractive = isInteractive;
    if (!isInteractive) {
      this.tracker?.dispose();
      this.isTracking = false;
      if (this.pressTime != null) this.abandon(now());
    }
    const surface = this.elements?.surface;
    if (surface) getGestureHost(surface.ownerDocument).update(surface);
  }

  /** 轨道的另一状态（每次值变化后重传）。 */
  setOtherTrack(otherTrack: TrackState): void {
    const previous = this.otherTrack;
    this.otherTrack = otherTrack;
    if (this.baseHeld && !sameTrackState(previous, otherTrack)) {
      this.landBase(now());
    }
  }

  setDefaultThumb(
    thumb: {readonly off: number; readonly on: number} | null,
  ): void {
    this.defaultThumb = thumb;
  }

  setGeometry(geometry: SwitchTouchGeometry): void {
    this.geometry = geometry;
    this.isGeometryMeasured = false;
    this.thumb?.set({x: 0, scaleX: 1, scaleY: 1});
  }

  /** 从渲染盒读拇指几何（轨道盒 + 拇指计算尺寸；scale 不影响计算尺寸）。 */
  private measureGeometry(): void {
    const track = this.elements?.track;
    const thumb = this.elements?.thumb;
    if (track == null) return;
    const box = track.getBoundingClientRect();
    const trackWidth = box.width - 2 * track.clientLeft;
    const trackHeight = box.height - 2 * track.clientTop;
    if (!(trackWidth > 0 && trackHeight > 0)) return;
    this.isGeometryMeasured = true;
    const style = thumb == null ? null : getComputedStyle(thumb);
    const thumbWidth = style == null ? NaN : parseFloat(style.width);
    const thumbHeight = style == null ? NaN : parseFloat(style.height);
    this.geometry = switchTouchGeometry(
      trackWidth,
      trackHeight,
      thumbWidth > 0 && thumbHeight > 0
        ? {width: thumbWidth, height: thumbHeight}
        : undefined,
    );
  }

  /** 渲染值变了：CSS 已移动拇指静止位置；先 rebase delta，再驱动视觉到新值。 */
  setValue(isOn: boolean): void {
    if (isOn === this.isOn) return;
    const previous = this.isOn;
    this.isOn = isOn;
    const thumb = this.thumb;
    if (thumb == null) {
      this.isVisuallyOn = isOn;
      return;
    }
    const time = now();
    let measured: SwitchTouchGeometry | null = null;
    if (!this.isGeometryMeasured && this.defaultThumb != null) {
      this.measureGeometry();
      measured = this.geometry;
      const size = this.attachedThumb ?? this.defaultThumb[previous ? 'on' : 'off'];
      this.geometry = switchTouchGeometry(measured.trackWidth, measured.trackHeight, {
        width: size,
        height: size,
      });
    }
    const springs = thumb.reducedMotion() === 'off';
    thumb.rebase({
      x: this.direction * (this.rest(previous) - this.rest(isOn)),
    });
    const before = this.geometry;
    if (measured == null) this.measureGeometry();
    else this.geometry = measured;
    if (springs) this.rescaleThumb(before, this.geometry, time);
    const fade = this.fade;
    if (fade != null) {
      this.landBase(time);
      if (this.isVisuallyOn !== isOn || !this.holdBase()) {
        this.swapFade(time);
      }
    }
    const wasDragging = this.drag != null && !this.released;
    if (wasDragging) {
      // 手势进行中应用改了值：值优先，手势结束且不提交。
      this.drag = null;
      this.released = true;
      this.pressEnded();
    }
    if (
      springs ||
      wasDragging ||
      this.pendingTravel ||
      this.isVisuallyOn !== isOn
    ) {
      const touchRelease = this.pendingTravel;
      this.pendingTravel = false;
      this.showSide(isOn, time, thumb.getVelocity('x', time), touchRelease);
    }
  }

  // --- 触摸 -----------------------------------------------------------------

  private touchDown(time: number): void {
    this.measureGeometry();
    this.landBase(time);
    this.released = false;
    this.pendingTravel = false;
    this.drag = null;
    this.lastTravel = 0;
    this.downOffset = this.offsetAt(time);
  }

  /** 一次 pointer 事件：Switch 在这里读拇指（动画没有自己的起点）。 */
  private onControlEvent(
    event: ControlEvent,
    touch: GestureTouch,
  ): void {
    const travel = touch.x - touch.startX;
    const time = now();
    switch (event) {
      case 'touchDown':
        this.isTracking = true;
        this.touchDown(time);
        return;
      case 'touchDragInside':
      case 'touchDragOutside':
        if (this.released || !this.isInteractive) return;
        if (this.pressTime == null) {
          if (Math.abs(travel) < PAN_HYSTERESIS) return;
          // pan 会在这里开始：开关接管横向拖拽。
          this.pressBegan(time);
        }
        this.move(time, travel);
        return;
      case 'touchUpInside':
      case 'touchUpOutside':
        this.isTracking = false;
        if (this.released || !this.isInteractive) return;
        this.move(time, travel);
        if (this.drag?.flip.didFlip !== true && event === 'touchUpInside') {
          // 轻点 / 按住 / 短拖：浏览器自己的 click 激活它。只有手指的抬手
          // 可能没有 click（按住）；鼠标/笔只要在 input 上释放就有 click。
          this.release(time, {
            byBrowserClick: true,
            clicksIfNoBrowserClick: touch.pointerType === 'touch',
          });
          return;
        }
        if (
          touch.pointerType !== 'touch' &&
          (event === 'touchUpOutside' || this.drag?.flip.didFlip !== true)
        ) {
          // 鼠标/笔在 tracking 边界外释放：开关不理，press 可撤回（WCAG 2.5.2）。
          this.released = true;
          this.abandon(time);
          return;
        }
        if (this.elements != null) {
          armClickGuard(this.elements.input.ownerDocument);
        }
        this.release(time);
        return;
      case 'touchCancel':
        this.isTracking = false;
        if (!this.released) {
          this.released = true;
          this.abandon(time);
        }
        return;
      case 'touchDragEnter':
      case 'touchDragExit':
        return;
    }
  }

  /** 一个拖拽/按压事件：把拇指重定向到手指（一次样式写）并 step flip。 */
  private move(time: number, travel: number | null): void {
    const thumb = this.thumb;
    if (this.isStepping) return;
    this.isStepping = true;
    queueMicrotask(() => {
      this.isStepping = false;
    });
    const x = this.direction * (travel ?? this.lastTravel);
    this.lastTravel = travel ?? this.lastTravel;
    const drag = (this.drag ??= {
      start: this.downOffset,
      flip: startFlip(this.isOn),
    });
    if (thumb != null) {
      const target = this.toX(dragTarget(drag.start, x, this.geometry));
      if (thumb.reducedMotion() === 'off') {
        thumb.animate({x: target}, {spring: TRACKING});
      } else {
        thumb.set({x: target});
      }
    }
    drag.flip = stepFlip(drag.flip, x, this.geometry);
    if (drag.flip.isVisuallyOn !== this.isVisuallyOn) {
      this.showWell(drag.flip.isVisuallyOn, time);
    }
  }

  /**
   * 手指在轻点/按住/拖拽后抬起。`byBrowserClick`：浏览器自己的 click 激活
   * input，本实现只在 click 没来时点 input。
   */
  private release(
    time: number,
    {
      byBrowserClick = false,
      clicksIfNoBrowserClick = true,
    }: {byBrowserClick?: boolean; clicksIfNoBrowserClick?: boolean} = {},
  ): void {
    if (this.released) return;
    this.released = true;
    this.clearTimers();
    const commit = commitOnRelease(this.drag?.flip ?? null, this.isOn);
    this.drag = null;
    if (this.pressTime == null) this.pressBegan(time);
    if (
      commit !== this.isOn &&
      this.thumb != null &&
      this.thumb.reducedMotion({touchRelease: true}) !== 'off'
    ) {
      // Reduce Motion：位移是一次交叉淡化，在值提交时播（setValue）。
      this.pendingTravel = true;
      this.showWell(commit, time, true);
    } else {
      this.showSide(commit, time, undefined, true);
    }
    this.pressEnded(time, true);
    const surface = this.elements?.surface;
    if (byBrowserClick && surface != null) {
      this.endBrowserClickWait = awaitBrowserClick(surface, {
        onClicked: () => {
          this.endBrowserClickWait = null;
          this.scheduleReconcile();
        },
        onNoClick: () => {
          this.endBrowserClickWait = null;
          if (clicksIfNoBrowserClick && commit !== this.isOn) this.clickInput();
          this.scheduleReconcile();
        },
      });
      return;
    }
    if (commit !== this.isOn) this.clickInput();
    this.scheduleReconcile();
  }

  /** 开关点自己的 input；共享 click guard 吞掉浏览器迟到的那次 click。 */
  private clickInput(): void {
    const input = this.elements?.input;
    if (input != null) clickForLift(input);
  }

  /** 拥有者保留了旧值：视觉回到旧值。 */
  private scheduleReconcile(): void {
    if (this.reconcileTimer != null) clearTimeout(this.reconcileTimer);
    this.reconcileTimer = setTimeout(() => {
      this.reconcileTimer = null;
      if (this.drag == null && this.isVisuallyOn !== this.isOn) {
        this.pendingTravel = false;
        this.showSide(this.isOn, now(), undefined, true);
      }
    }, 0);
  }

  /** 触摸结束但没有 release（被取消，或开关被禁用）。 */
  private abandon(time: number): void {
    this.drag = null;
    this.showSide(this.isOn, time, undefined, true);
    this.pressEnded(time, true);
  }

  // --- 视觉 -----------------------------------------------------------------

  private rest(isOn: boolean): number {
    return isOn ? this.geometry.travel : 0;
  }

  /** 拇指偏移对应动画器的 x（相对 CSS 静止位置、沿书写方向）。 */
  private toX(offset: number): number {
    return this.direction * (offset - this.rest(this.isOn));
  }

  /** `time` 时拇指在屏幕上的偏移（来自曲线）。 */
  private offsetAt(time: number): number {
    const x = this.thumb?.get('x', time) ?? 0;
    return this.rest(this.isOn) + this.direction * x;
  }

  private showWell(isOn: boolean, time: number, touchRelease = false): void {
    this.isVisuallyOn = isOn;
    this.paintFade();
    this.animateFade(time, undefined, touchRelease);
  }

  /** 淡化层朝视觉侧走（on: wellOn，off: wellOff）；与值同侧时透明。 */
  private animateFade(
    time: number,
    velocity?: number,
    touchRelease = false,
  ): void {
    this.fade?.animate(
      {opacity: this.isVisuallyOn === this.isOn ? 0 : 1},
      {
        spring: this.isVisuallyOn ? switchControl.wellOn : switchControl.wellOff,
        velocity: velocity == null ? undefined : {opacity: velocity},
      },
      {touchRelease},
    );
  }

  /**
   * 轨道现在显示新值的填充。淡化层换成另一状态的填充色与不透明度补数，
   * 屏幕上不变，淡化继续朝视觉侧走（同一时钟）。
   */
  private swapFade(time: number): void {
    const fade = this.fade;
    if (fade == null) return;
    const opacity = fade.get('opacity', time);
    const fadeVelocity = fade.getVelocity('opacity', time);
    this.paintFade();
    fade.rebase({opacity: 1 - 2 * opacity});
    this.animateFade(time, -fadeVelocity);
  }

  /** 把轨道自身填充保持在上一状态，直到淡化落定；无可读来源时返回 false。 */
  private holdBase(): boolean {
    const track = this.elements?.track;
    const fade = this.fade;
    if (track == null || fade == null || this.otherTrack == null) return false;
    track.style.setProperty(BASE_FILL, readFillOf(track, this.otherTrack));
    this.baseHeld = true;
    const hold = ++this.baseHold;
    void fade.atRest(['opacity']).then(() => {
      if (hold === this.baseHold) this.landBase(now());
    });
    return true;
  }

  /** 结束保持的填充：轨道重新显示自身值的填充，淡化层在下面换色。 */
  private landBase(time: number): void {
    if (!this.baseHeld) return;
    this.baseHeld = false;
    this.baseHold++;
    this.elements?.track.style.removeProperty(BASE_FILL);
    this.swapFade(time);
  }

  /** 淡化层的颜色：轨道在另一状态下的填充。 */
  private paintFade(): void {
    const track = this.elements?.track;
    if (track == null || this.fade == null || this.otherTrack == null) return;
    track.style.setProperty(FADE_FILL, readFillOf(track, this.otherTrack));
    track.setAttribute(FADE_ATTRIBUTE, '');
    this.elements?.thumb.setAttribute(SHADOW_ATTRIBUTE, '');
  }

  /** 轨道颜色与拇指朝某一侧走。 */
  private showSide(
    isOn: boolean,
    time: number,
    velocity?: number,
    touchRelease = false,
  ): void {
    if (isOn !== this.isVisuallyOn) this.showWell(isOn, time, touchRelease);
    this.thumb?.animate(
      {x: this.toX(this.rest(isOn))},
      {
        spring: TRAVEL,
        velocity: velocity == null ? undefined : {x: velocity},
      },
      {touchRelease},
    );
  }

  /** 按压开始：开关持有触摸，拇指抬升。 */
  private pressBegan(time: number): void {
    this.pressTime = time;
    this.lift(time);
  }

  /** 按压结束（release / cancel / 被禁用）。 */
  private pressEnded(time: number = now(), touchRelease = false): void {
    this.pressTime = null;
    this.settle(time, touchRelease);
  }

  /**
   * 拇指绕中心长到四周间隙的一半，抬升阴影淡入。Reduce Motion 下不抬升
   * （抬升是没有自己淡化的反馈）。
   */
  private lift(time: number): void {
    const thumb = this.thumb;
    if (thumb == null || thumb.reducedMotion() !== 'off') return;
    this.liftTime = time;
    const lift = thumb.animate(
      {scaleX: this.geometry.liftScaleX, scaleY: this.geometry.liftScaleY},
      {spring: switchControl.lift},
    );
    this.shadow?.animate({opacity: 1}, {spring: switchControl.lift});
    void lift.started.then(start => {
      if (this.liftTime === time) this.liftTime = start;
    });
  }

  /**
   * 按压后拇指落回，不早于抬升后 minimumLiftMs。每条属性一条曲线，现在建好，
   * 落定从合成器时钟开始（本实现：rAF 时钟）。
   */
  private settle(time: number, touchRelease: boolean): void {
    const liftTime = this.liftTime;
    if (liftTime == null) return;
    this.liftTime = null;
    const lift = toSpring(switchControl.lift);
    const settle = toSpring(switchControl.settle);
    this.settleAt = maySettleAt(time, liftTime, switchControl.minimumLiftMs);
    const hold = (this.settleAt - time) / 1000;
    const play = (
      animator: Animator | null,
      property: 'scaleX' | 'scaleY' | 'opacity',
      lifted: number,
      rest: number,
      threshold: number,
    ): void => {
      if (animator == null) return;
      animator.play(
        {
          [property]: liftThenSettle({
            from: animator.get(property, time),
            velocity: animator.getVelocity(property, time),
            lifted,
            rest,
            holdSeconds: hold,
            threshold,
            lift,
            settle,
          }),
        },
        {touchRelease},
      );
    };
    play(this.thumb, 'scaleX', this.geometry.liftScaleX, 1, 1e-4);
    play(this.thumb, 'scaleY', this.geometry.liftScaleY, 1, 1e-4);
    play(this.shadow, 'opacity', 1, 0, 1e-3);
  }

  /**
   * 值的改变让拇指盒换尺寸（on 圈更大）：scale 带上旧尺寸，画面不跳；再朝
   * 新盒走落定（按住时朝抬升值）。
   */
  private rescaleThumb(
    before: SwitchTouchGeometry,
    after: SwitchTouchGeometry,
    time: number,
  ): void {
    const thumb = this.thumb;
    if (
      thumb == null ||
      !(before.thumbWidth > 0 && before.thumbHeight > 0) ||
      !(after.thumbWidth > 0 && after.thumbHeight > 0) ||
      (before.thumbWidth === after.thumbWidth &&
        before.thumbHeight === after.thumbHeight)
    ) {
      return;
    }
    const held = this.liftTime != null;
    const hold = this.settleAt == null ? 0 : Math.max(0, this.settleAt - time) / 1000;
    for (const [property, factor, lifted] of [
      ['scaleX', before.thumbWidth / after.thumbWidth, before.liftScaleX],
      ['scaleY', before.thumbHeight / after.thumbHeight, before.liftScaleY],
    ] as const) {
      const keep = lifted * factor;
      thumb.play({
        [property]: liftThenSettle({
          from: thumb.get(property, time) * factor,
          velocity: thumb.getVelocity(property, time) * factor,
          lifted: keep,
          rest: held ? keep : 1,
          holdSeconds: held ? 0 : hold,
          threshold: 1e-4,
          lift: toSpring(switchControl.lift),
          settle: toSpring(switchControl.settle),
        }),
      });
    }
  }

  private clearTimers(): void {
    this.endBrowserClickWait?.();
    this.endBrowserClickWait = null;
    if (this.reconcileTimer != null) {
      clearTimeout(this.reconcileTimer);
      this.reconcileTimer = null;
    }
  }
}

/**
 * Switch 的手势：每种指针都挂，coarse 主指针下带触摸表现。部件必须一直渲染
 * （并带触摸样式），hook 只负责动画与监听。
 */
export function useSwitchTouch(
  parts: SwitchTouchParts,
  options: () => SwitchTouchOptions,
): void {
  const isTouch = useMediaQuery(TOUCH_QUERY, false);
  const initial = options();
  const [trackWidth, trackHeight] = initial.trackSize;
  const controller = new SwitchTouchController(
    initial.isOn,
    switchTouchGeometry(trackWidth, trackHeight),
  );
  controller.setInteractive(initial.isInteractive);
  let attached = false;

  const attach = (): void => {
    const current = options();
    const surface = parts.surface.value;
    const input = parts.input.value;
    const thumb = parts.thumb.value;
    const track = parts.track.value;
    if (
      current.isDisabled ||
      surface == null ||
      input == null ||
      thumb == null ||
      track == null
    ) {
      return;
    }
    controller.attach(
      {surface, input, thumb, track},
      isTouch.value ? 'touch' : 'pointer',
    );
    attached = true;
  };
  const detach = (): void => {
    if (!attached) return;
    attached = false;
    controller.detach();
  };

  watch(
    () => [options().isDisabled, isTouch.value],
    () => {
      detach();
      attach();
    },
    {flush: 'post'},
  );
  // 标签位置/尺寸变化可能重建包装元素：DOM 更新后重新挂到当前节点。
  watch(
    () => options().layoutKey?.(),
    () => {
      detach();
      attach();
    },
    {flush: 'post'},
  );
  watch(
    () => options().isInteractive,
    next => controller.setInteractive(next),
  );
  watch(
    () => options().otherTrackProps,
    next => controller.setOtherTrack(trackStateOf(next)),
    {immediate: true},
  );
  watch(
    () => options().isOn,
    next => controller.setValue(next),
    {immediate: true},
  );
  watch(
    () => options().trackSize,
    ([width, height]) => controller.setGeometry(switchTouchGeometry(width, height)),
  );
  watch(
    () => options().thumbSize,
    thumb => controller.setDefaultThumb(thumb ?? null),
    {immediate: true},
  );

  onMounted(attach);
  onBeforeUnmount(detach);
}

export {switchTouchGeometry};
