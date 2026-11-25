// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Swipe/useSwipeAction.ts
//          + src/motion/uikit/swipeActions.ts（阈值常量）

/**
 * @file useSwipeAction.ts
 * @input 每侧面板窗口与条目（回调 ref；行根是窗口的父元素）、每侧条目数、
 *   触发最外层条目的回调、确认判定；以及 `gestures/*` / `motion/*` 的
 *   最小等价物（本文件内联）
 * @output `useSwipeAction`（停靠点、动作、行背后的手指模型）；释放规则
 *   `resolveRelease` / `confirmPoint` / `confirmedOffset`；`isSwipeOpen`；
 *   CSS 属性名常量
 * @position 仅被 `SwipeActionsLayer` 使用，经 `createSwipe` 送到行上。
 *
 * 输入层复用已落地的 `composables/gestures`（w11-gestures）：`createPan` 提供
 * 官方 `PanGestureRecognizer` 的 claim/轴锁/速度/触控板连续滚动/单指规则。
 *
 * 释放使用共享停靠投影和弹簧。拖拽期间由 Swipe 推导确认区段和动作。
 */

import {onBeforeUnmount, onMounted, shallowRef, type ShallowRef} from 'vue';
import {getGestureHost, TapGestureRecognizer} from '../../composables/gestures';
import {lockSelection} from '../../composables/gestures/selectionLock';
import {setPressHeld} from '../../composables/pressFeedback';
import {createSnapDrag, DEFAULT_FLICK_THRESHOLD, type SettleOptions, type SnapDrag, type SnapDragMove, type SnapDragTarget} from '../../composables/createDragToSnapPoints';
import {resolveSnapPoint} from '../../motion/resolveSnapPoint';
import {resolveMotion} from '../../motion/resolveMotion';
import {reducedMotionFade} from '../../motion/reducedMotion';
import type {CompositorPart} from '../../composables/compositorSettle';
import {solveSpring, toSpring, type SpringCurve, type SpringDescription} from '../../motion/spring';

// =============================================================================
// 常量（官方 `motion/uikit/swipeActions.ts`，只保留本实现需要的叶子）
// =============================================================================

/** UIKit 滑动操作域的阈值。 */
export const SWIPE = {
  /** 行从浏览器手中接管触摸的横向位移（px）。 */
  claim: 8,
  /** UIKit 手指滑动开始前的死区（px）。 */
  hysteresis: 25,
  /** 慢速释放越过打开宽度的这个比例就打开。 */
  openFraction: 0.5,
  /** 释放速度达到这个值（px/s）就沿运动方向。 */
  releaseVelocity: 48,
  /** 确认位移距行远边缘的距离（px）。 */
  confirmInset: 29,
  /** 从打开宽度到确认位移之间走到这个比例就确认。 */
  confirmFraction: 0.69,
  /** 触发操作后行滑出边缘的距离（px）。 */
  slideOutOvershoot: 24,
} as const;

/** 行停在打开状态（`reveal` 才有）。 */
export type SwipeReleaseBehavior = 'reveal' | 'commit';

/** 一次释放落在哪里。 */
export type SwipeRelease = 'closed' | 'open' | 'perform';

/**
 * 一次释放落在哪里。`travel`（px, ≥0）与 `velocity`（px/s）是逻辑值：朝被揭开
 * 的一侧为正。`isConfirmed`：抬起时手指越过确认点；`wasConfirmed`：本次滑动中
 * 曾越过。确认的释放触发最外层条目。`commit` 下其它释放不触发也不静止。
 */
export function resolveRelease({
  travel,
  velocity,
  openWidth,
  isConfirmed,
  wasConfirmed,
  behavior,
}: {
  travel: number;
  velocity: number;
  openWidth: number;
  isConfirmed: boolean;
  wasConfirmed: boolean;
  behavior: SwipeReleaseBehavior;
}): SwipeRelease {
  if (isConfirmed) {
    return 'perform';
  }
  if (behavior === 'commit' || wasConfirmed) {
    return 'closed';
  }
  if (velocity >= SWIPE.releaseVelocity) {
    return 'open';
  }
  if (velocity <= -SWIPE.releaseVelocity) {
    return 'closed';
  }
  return travel >= SWIPE.openFraction * openWidth ? 'open' : 'closed';
}

/**
 * 全滑确认的位移：从打开宽度到确认位移之间的 `confirmFraction` 处，且不短于
 * 打开宽度。确认位移是行宽减去 `confirmInset`。
 */
export function confirmPoint(openWidth: number, rowWidth: number): number {
  const confirmAt = rowWidth - SWIPE.confirmInset;
  return Math.max(
    openWidth,
    openWidth + (confirmAt - openWidth) * SWIPE.confirmFraction,
  );
}

/** 全滑确认后行的位移（UIKit 的 `confirmationThreshold`）。 */
export function confirmedOffset(rowWidth: number): number {
  return rowWidth - SWIPE.confirmInset;
}

// =============================================================================
// 类型
// =============================================================================

export type SwipeSide = 'leading' | 'trailing';
export type SwipeBehavior = 'reveal' | 'commit';

export type SwipePhase =
  /** 静止、关闭。 */
  | 'idle'
  /** 拖拽驱动行。 */
  | 'dragging'
  /** 正在落到释放/点击/关闭送去的位置。 */
  | 'settling'
  /** 打开静止，该侧面板可点（仅 `reveal`）。 */
  | 'resting'
  /** 带 `hasRemoval` 的条目触发后行停在外面。 */
  | 'held';

export interface SwipeState {
  phase: SwipePhase;
  /** 被揭开（或将要被揭开）的一侧。 */
  side: SwipeSide;
  /** 确认的全滑：此时松手触发最外层条目。 */
  isArmed: boolean;
  /** 覆盖该侧面板的条目下标；无则 null。 */
  cover: number | null;
  /** 进行中的 settle 落在哪里（仅 `settling`）。 */
  landing?: 'idle' | 'resting' | 'held';
}

/** 行是打开的：静止打开，或正在落到打开。 */
export function isSwipeOpen(state: SwipeState): boolean {
  return (
    state.phase === 'resting' ||
    (state.phase === 'settling' && state.landing === 'resting')
  );
}

/** 行根上的位移，物理 px：每个部件都读它。 */
export const SWIPE_TRAVEL_PROPERTY = '--_item-swipe-travel';
/** 全滑确认程度，0..1，在行根上。 */
export const SWIPE_CONFIRM_PROPERTY = '--_item-swipe-confirm';
/** 一侧的几何：pin（物理 px），条目贴住轨道的基准位置。 */
export const SWIPE_PIN_PROPERTY = '--_item-swipe-pin';
/** 一侧的物理符号：左侧为 +1。 */
export const SWIPE_SIGN_PROPERTY = '--_item-swipe-sign';
/** 一侧的打开宽度（px）。 */
export const SWIPE_OPEN_PROPERTY = '--_item-swipe-open';
/** 确认全滑时最外层条目的位移（物理 px）。 */
export const SWIPE_SLIDE_PROPERTY = '--_item-swipe-slide';

/** 一侧面板上手势读取的元素回调 ref。 */
export interface SwipePanelRefs {
  panel: (element: HTMLElement | null) => void;
  entry: (key: string) => (element: HTMLElement | null) => void;
  outer: (element: HTMLElement | null) => void;
}

export interface UseSwipeActionOptions {
  behavior: SwipeBehavior;
  /** 每侧条目数。没有条目的方向不会开始拖拽。 */
  sides: {leading: number; trailing: number};
  /** 触发该侧最外层条目；返回行是否保持在外（条目的 `hasRemoval`）。 */
  fireOutermost: (side: SwipeSide) => boolean;
  /** 该侧最外层条目能否触发（禁用条目不做全滑确认）。 */
  canConfirm: (side: SwipeSide) => boolean;
}

export interface UseSwipeActionResult {
  state: Readonly<ShallowRef<SwipeState>>;
  panelRefs: Record<SwipeSide, SwipePanelRefs>;
  /** 静止面板的条目被点击。 */
  activateEntry: (fire: () => void, holdsOut: boolean, cover: number) => void;
  /** 关闭打开的行。 */
  close: () => void;
  /** Escape 关闭焦点内的打开行。 */
  onKeyDown: (event: KeyboardEvent) => void;
  /** 手势附着的行根。 */
  rootRef: Readonly<ShallowRef<HTMLElement | null>>;
}

// =============================================================================
// 几何（纯函数）
// =============================================================================

export interface SwipeLayout {
  side: SwipeSide;
  /** inline 末端在右侧（LTR）时为 +1，RTL 为 −1。 */
  inlineSign: 1 | -1;
  /** 该侧条目自然宽度之和：行打开多远。 */
  openWidth: number;
  /** 最外层条目宽度。 */
  outerWidth: number;
  /** 行宽。 */
  rowWidth: number;
}

/** 朝 inline 末端拖动揭开 leading。 */
function sideFor(dx: number, inlineSign: 1 | -1): SwipeSide {
  return dx * inlineSign > 0 ? 'leading' : 'trailing';
}

/** 该侧面板在物理左侧时为 +1，右侧为 −1。 */
export function physicalSign(side: SwipeSide, inlineSign: 1 | -1): 1 | -1 {
  return side === 'leading' ? inlineSign : inlineSign === 1 ? -1 : 1;
}

// =============================================================================
// composable
// =============================================================================

const IDLE_STATE: SwipeState = {
  cover: null,
  isArmed: false,
  phase: 'idle',
  side: 'leading',
};

/** 低于这个位移行算静止、关闭。 */
const AT_REST_PX = 0.5;

const SWIPE_SETTLE = {mass: 2, stiffness: 200, damping: 100} satisfies SpringDescription;

interface SwipeSettleOptions extends SettleOptions {
  cover?: number | null;
}

/** 一侧面板，手势读取它的窗口与条目。 */
interface SidePanel {
  window: HTMLElement | null;
  /** 非最外层条目，按 key。 */
  entries: Map<string, HTMLElement>;
  entryRef: (key: string) => (element: HTMLElement | null) => void;
  outer: HTMLElement | null;
}

function createSidePanel(): SidePanel {
  const entries = new Map<string, HTMLElement>();
  const refs = new Map<string, (element: HTMLElement | null) => void>();
  return {
    entries,
    entryRef: key => {
      let ref = refs.get(key);
      if (ref == null) {
        ref = element => {
          if (element == null) {
            entries.delete(key);
          } else {
            entries.set(key, element);
          }
        };
        refs.set(key, ref);
      }
      return ref;
    },
    outer: null,
    window: null,
  };
}

/** 条目自然宽度之和（含最外层）：行打开多远。 */
function openWidthOf(side: SidePanel): number {
  let width = side.outer?.offsetWidth ?? 0;
  for (const entry of side.entries.values()) {
    width += entry.offsetWidth;
  }
  return width;
}

/** 一次手指拖拽的模型（官方 `Drag`）。 */
interface Drag {
  layout: SwipeLayout;
  confirmAt: number;
  canConfirm: boolean;
  /** 触控板滚动驱动，而非手指/笔。 */
  isScroll: boolean;
  started: boolean;
  startSign: number;
  baseTravel: number;
  raw: number;
  held: number;
  isArmed: boolean;
  wasConfirmed: boolean;
  lead: number;
  dipUntil?: number;
  leadMotion: {curve: SpringCurve; start: number; end: number} | null;
}

/**
 * 行的一次滑动走共享拖拽路径（官方 `createSnapDrag`）。行声明每侧的停靠点：
 * 静止、打开宽度、滑出到行边缘之外（全滑）。它同时声明自己的动作。拖拽把行的
 * 位移写进根上的自定义属性，面板的每个部件都读它（`SwipeActionsLayer`）。
 */
export function useSwipeAction(
  options: UseSwipeActionOptions | (() => UseSwipeActionOptions),
): UseSwipeActionResult {
  const readOptions = (): UseSwipeActionOptions =>
    typeof options === 'function' ? options() : options;

  const state = shallowRef<SwipeState>(IDLE_STATE);
  const rootRef = shallowRef<HTMLElement | null>(null);
  const panels: Record<SwipeSide, SidePanel> = {
    leading: createSidePanel(),
    trailing: createSidePanel(),
  };
  const layoutRef: {current: SwipeLayout | null} = {current: null};
  const dragRef: {current: Drag | null} = {current: null};
  /** 当前画在屏幕上的物理位移。 */
  let presentedX = 0;
  let motion: SnapDrag | null = null;
  let pendingMotion: (() => void) | null = null;
  let leadFrame: number | undefined;
  let stopCloses: (() => void) | null = null;
  let pointer: {
    id: number;
    startX: number;
    startY: number;
    startTime: number;
    samples: {x: number; t: number}[];
    started: boolean;
    axisLocked: boolean;
    target: Element | null;
    isDismissTap: boolean;
  } | null = null;
  let activePointers = 0;

  // ---------------------------------------------------------------------------
  // 状态
  // ---------------------------------------------------------------------------

  const syncOpenCloses = (): void => {
    const isOpen = isSwipeOpen(state.value);
    if (isOpen && stopCloses == null) {
      stopCloses = subscribeOpenRowCloses();
    } else if (!isOpen && stopCloses != null) {
      stopCloses();
      stopCloses = null;
    }
  };

  const setState = (next: SwipeState): void => {
    const wasOpen = isSwipeOpen(state.value);
    state.value = next;
    const isOpen = isSwipeOpen(next);
    if (wasOpen !== isOpen) {
      if (rootRef.value) setPressHeld(rootRef.value, isOpen);
      syncOpenCloses();
    }
  };

  const panelRefs: Record<SwipeSide, SwipePanelRefs> = {
    leading: refsFor(panels.leading),
    trailing: refsFor(panels.trailing),
  };

  function refsFor(side: SidePanel): SwipePanelRefs {
    return {
      entry: key => side.entryRef(key),
      outer: element => {
        side.outer = element;
      },
      panel: element => {
        if (element?.parentElement != null) {
          rootRef.value = element.parentElement;
        }
        side.window = element;
      },
    };
  }

  // ---------------------------------------------------------------------------
  // 位移与动画
  // ---------------------------------------------------------------------------

  const presentedXNow = (): number => motion?.position() ?? presentedX;

  const travelNow = (layout: SwipeLayout): number =>
    Math.max(0, presentedXNow() * physicalSign(layout.side, layout.inlineSign));

  /**
   * 一次全滑的确认程度（物理位移）：短于确认点为 0，到确认位移为 1，中间线性。
   */
  const confirmOf = (x: number): number => {
    const layout = layoutRef.current;
    const current = state.value;
    if (
      layout == null ||
      current.side !== layout.side ||
      current.cover !== readOptions().sides[layout.side] - 1 ||
      !readOptions().canConfirm(layout.side)
    ) {
      return 0;
    }
    const travel = x * physicalSign(layout.side, layout.inlineSign);
    const from = confirmPoint(layout.openWidth, layout.rowWidth);
    const to = confirmedOffset(layout.rowWidth);
    if (to <= from) {
      return travel >= to ? 1 : 0;
    }
    return Math.min(1, Math.max(0, (travel - from) / (to - from)));
  };

  const writeTravel = (x: number): void => {
    presentedX = x;
    if (motion) {
      motion.animator.set({x}, {promote: false});
      return;
    }
    const root = rootRef.value;
    if (root == null) {
      return;
    }
    root.style.setProperty(SWIPE_TRAVEL_PROPERTY, `${x}px`);
    root.style.setProperty(SWIPE_CONFIRM_PROPERTY, String(confirmOf(x)));
  };

  function settleParts(root: HTMLElement): CompositorPart[] {
    const parts: CompositorPart[] = [{element: root, offset: travel => travel}];
    for (const side of ['leading', 'trailing'] as const) {
      const panel = panels[side].window;
      const track = panel?.firstElementChild as HTMLElement | null | undefined;
      if (!panel || !track) continue;
      const read = (name: string, fallback: number) => {
        const value = Number.parseFloat(panel.style.getPropertyValue(name));
        return Number.isFinite(value) ? value : fallback;
      };
      const pin = read(SWIPE_PIN_PROPERTY, 0);
      const sign = read(SWIPE_SIGN_PROPERTY, 1);
      const open = read(SWIPE_OPEN_PROPERTY, 0);
      const slide = read(SWIPE_SLIDE_PROPERTY, 0);
      const entryX = (travel: number) => pin - sign * Math.min(sign * travel, open);
      const layout = layoutRef.current;
      const confirmBends = layout?.side === side
        ? [sign * confirmPoint(layout.openWidth, layout.rowWidth), sign * confirmedOffset(layout.rowWidth)]
        : [];
      parts.push(
        {element: panel, offset: travel => -travel},
        {element: track, offset: travel => travel},
      );
      for (const entry of Array.from(track.children) as HTMLElement[]) {
        const isOuter = entry === track.lastElementChild;
        parts.push({
          element: entry,
          offset: isOuter ? travel => entryX(travel) + slide * confirmOf(travel) : entryX,
          bends: isOuter ? [sign * open, ...confirmBends] : [sign * open],
        });
      }
    }
    return parts;
  }

  function attachMotion(root: HTMLElement): void {
    motion = createSnapDrag(root, {
      axis: 'x',
      snapPoints: [presentedX],
      customProperty: {
        name: SWIPE_TRAVEL_PROPERTY,
        syntax: '<length>',
        companion: {name: SWIPE_CONFIRM_PROPERTY, syntax: '<number>', map: confirmOf},
      },
      pan: {
        allowedPointerTypes: ['touch', 'pen'],
        allowedScrollTypes: ['continuous'],
        hysteresis: SWIPE.claim,
        maximumNumberOfTouches: 1,
        name: 'Item.swipe',
        selectionLock: lockSelection,
        shouldBegin: shouldBeginPan,
        shouldReceiveTouch: shouldReceiveSwipeTouch,
      },
      model: {
        begin,
        move: track,
        release: end => {
          release(end.velocity, end.input === 'touch');
          return null;
        },
        cancel: () => {
          cancel();
          return null;
        },
      },
      compositorParts: typeof root.animate === 'function' ? () => settleParts(root) : undefined,
      onSettle: () => {
        const landed = pendingMotion;
        pendingMotion = null;
        landed?.();
      },
    });
  }

  function animateTravel(target: number, onDone: () => void, settleOptions: SettleOptions): void {
    if (!motion) {
      writeTravel(target);
      onDone();
      return;
    }
    pendingMotion = onDone;
    motion.settleAt(target, settleOptions);
  }

  // ---------------------------------------------------------------------------
  // 关闭订阅（外部指针、滚动）
  // ---------------------------------------------------------------------------

  /** 打开行内容里第一个可聚焦元素（关闭静止面板时焦点落点）。 */
  function focusRowContent(root: HTMLElement): void {
    const candidates = root.querySelectorAll<HTMLElement>(
      'button, a[href], input, [tabindex]:not([tabindex="-1"])',
    );
    for (const el of candidates) {
      if (el.closest('[data-swipe-panel]') == null) {
        el.focus();
        return;
      }
    }
    const view = root.ownerDocument.defaultView;
    const active = root.ownerDocument.activeElement;
    if (view != null && active instanceof view.HTMLElement) {
      active.blur();
    }
  }

  /**
   * 打开行的关闭：外部任意指针按下、任何能移动它的滚动（焦点在打开面板内
   * 除外）。同一时刻只有一行打开，因为关闭不依赖共享状态。
   */
  function subscribeOpenRowCloses(): () => void {
    const root = rootRef.value;
    if (root == null) {
      return () => {};
    }
    const doc = root.ownerDocument;
    const onOutside = (event: PointerEvent): void => {
      if (event.target instanceof Node && !root.contains(event.target)) {
        close();
      }
    };
    const onScroll = (event: Event): void => {
      const target = event.target;
      if (
        !(
          target === doc ||
          (target instanceof Element && target.contains(root))
        )
      ) {
        return;
      }
      const side = layoutRef.current?.side;
      const panel =
        side == null ? null : root.querySelector(`[data-swipe-panel="${side}"]`);
      if (panel?.contains(doc.activeElement) !== true) {
        close();
      }
    };
    doc.addEventListener('pointerdown', onOutside, true);
    doc.addEventListener('scroll', onScroll, {capture: true, passive: true});
    return () => {
      doc.removeEventListener('pointerdown', onOutside, true);
      doc.removeEventListener('scroll', onScroll, true);
    };
  }

  // ---------------------------------------------------------------------------
  // settle / 动作
  // ---------------------------------------------------------------------------

  type Stop = 'rest' | 'open' | 'out';

  /** 把行落到 `stop` 并进入 `phase`。 */
  function settle(
    layout: SwipeLayout,
    stop: Stop,
    phase: 'idle' | 'resting' | 'held',
    options: SwipeSettleOptions = {},
  ): void {
    layoutRef.current = layout;
    setState({
      cover: options.cover ?? null,
      isArmed: false,
      landing: phase,
      phase: 'settling',
      side: layout.side,
    });
    const sign = physicalSign(layout.side, layout.inlineSign);
    const target =
      stop === 'rest'
        ? 0
        : stop === 'open'
          ? sign * layout.openWidth
          : sign * (layout.rowWidth + SWIPE.slideOutOvershoot);
    animateTravel(target, () => {
      if (stop === 'out') {
        if (state.value.phase === 'settling') {
          setState({
            cover: state.value.cover,
            isArmed: false,
            phase: 'held',
            side: layout.side,
          });
        }
        return;
      }
      setState(
        stop === 'rest'
          ? IDLE_STATE
          : {cover: null, isArmed: false, phase: 'resting', side: layout.side},
      );
    }, options);
  }

  /**
   * 向行滑出的边缘滑动并在行内容离开盒子时触发 `fire`；`fire` 返回 true 时
   * 行保持在外（`hasRemoval`），否则弹回。
   */
  function slideOutThenFire(
    layout: SwipeLayout,
    fire: () => boolean,
    options: SwipeSettleOptions & {cover: number},
  ): void {
    layoutRef.current = layout;
    setState({
      cover: options.cover,
      isArmed: false,
      landing: 'held',
      phase: 'settling',
      side: layout.side,
    });
    const sign = physicalSign(layout.side, layout.inlineSign);
    const target = sign * (layout.rowWidth + SWIPE.slideOutOvershoot);
    let fired = false;
    let holds = false;
    const maybeFire = (x: number): void => {
      if (fired || Math.abs(x) < layout.rowWidth) {
        return;
      }
      fired = true;
      holds = fire();
    };
    animateTravel(
      target,
      () => {
        maybeFire(target);
        if (!fired) {
          fired = true;
          holds = fire();
        }
        if (holds) {
          setState({
            cover: options.cover,
            isArmed: false,
            phase: 'held',
            side: layout.side,
          });
        } else {
          settle(layout, 'rest', 'idle', {cover: options.cover, spring: options.spring});
        }
      },
      {
        ...options,
        onPass: {offset: sign * layout.rowWidth, direction: sign, call: () => maybeFire(target)},
      },
    );
  }

  /** 确认的全滑：滑出，最外层条目覆盖行的位置，行离开时触发。 */
  function slideOutAndFire(layout: SwipeLayout, motion: SettleOptions): void {
    const cover = readOptions().sides[layout.side] - 1;
    slideOutThenFire(
      layout,
      () => readOptions().fireOutermost(layout.side),
      {cover, ...motion},
    );
  }

  /** 关闭打开的行。 */
  function close(start?: SettleOptions['start']): void {
    const layout = layoutRef.current;
    if (!isSwipeOpen(state.value) || layout == null) {
      return;
    }
    const root = rootRef.value;
    if (root != null && root.contains(root.ownerDocument.activeElement)) {
      focusRowContent(root);
    }
    settle(layout, 'rest', 'idle', {spring: SWIPE_SETTLE, start});
  }

  /** 静止面板的条目被点击。 */
  function activateEntry(
    fire: () => void,
    holdsOut: boolean,
    cover: number,
  ): void {
    const layout = layoutRef.current;
    if (!isSwipeOpen(state.value) || layout == null) {
      return;
    }
    const root = rootRef.value;
    if (root != null && root.contains(root.ownerDocument.activeElement)) {
      focusRowContent(root);
    }
    if (holdsOut) {
      slideOutThenFire(layout, () => {
        fire();
        return true;
      }, {cover, spring: SWIPE_SETTLE, start: 'next-frame'});
      return;
    }
    fire();
    settle(layout, 'rest', 'idle', {cover, spring: SWIPE_SETTLE, start: 'next-frame'});
  }

  // ---------------------------------------------------------------------------
  // 拖拽模型
  // ---------------------------------------------------------------------------

  const isRtl = (root: HTMLElement): boolean =>
    root.ownerDocument.defaultView?.getComputedStyle(root).direction === 'rtl';

  function begin(move: SnapDragMove): boolean {
    const root = rootRef.value;
    if (!root || state.value.phase === 'held') return false;
    const inlineSign: 1 | -1 = isRtl(root) ? -1 : 1;
    const side = Math.abs(move.start) > AT_REST_PX
      ? move.start * inlineSign > 0 ? 'leading' : 'trailing'
      : sideFor(move.total, inlineSign);
    const layout: SwipeLayout = {
      inlineSign,
      openWidth: openWidthOf(panels[side]),
      outerWidth: panels[side].outer?.offsetWidth ?? 0,
      rowWidth: root.clientWidth,
      side,
    };
    const sign = physicalSign(side, inlineSign);
    const panel = panels[side].window;
    panel?.style.setProperty(SWIPE_PIN_PROPERTY, `${sign * layout.openWidth}px`);
    panel?.style.setProperty(SWIPE_SIGN_PROPERTY, String(sign));
    panel?.style.setProperty(SWIPE_OPEN_PROPERTY, `${layout.openWidth}px`);
    panel?.style.setProperty(
      SWIPE_SLIDE_PROPERTY,
      `${sign * (layout.openWidth - layout.outerWidth)}px`,
    );
    layoutRef.current = layout;
    // 两个及以上条目的一侧，只有从打开的行（或按在其最外层条目上）开始
    // 的拖拽才会确认全滑（官方 `isDeliberate`）。
    const current = state.value;
    const isDeliberate =
      (move.input !== 'scroll' && landedOn === side) ||
      (current.side === side &&
        (isSwipeOpen(current) ||
          current.cover === readOptions().sides[side] - 1));
    dragRef.current = {
      baseTravel: 0,
      canConfirm:
        readOptions().canConfirm(side) &&
        (readOptions().sides[side] < 2 || isDeliberate),
      confirmAt: confirmPoint(layout.openWidth, layout.rowWidth),
      isArmed: false,
      isScroll: move.input === 'scroll',
      layout,
      raw: 0,
      held: 0,
      started: false,
      startSign: 1,
      wasConfirmed: false,
      lead: 0,
      leadMotion: null,
    };
    return true;
  }

  function stopLeadFrames(): void {
    if (leadFrame !== undefined) {
      rootRef.value?.ownerDocument.defaultView?.cancelAnimationFrame(leadFrame);
      leadFrame = undefined;
    }
  }

  function leadAt(drag: Drag, time: number): number {
    const motion = drag.leadMotion;
    return motion && time < motion.end ? motion.curve.value((time - motion.start) / 1000) : drag.lead;
  }

  function drawLeadFrame(time: number): void {
    leadFrame = undefined;
    const drag = dragRef.current;
    if (!drag || !drag.leadMotion) return;
    const sign = physicalSign(drag.layout.side, drag.layout.inlineSign);
    writeTravel(sign * (drag.held + leadAt(drag, time)));
    if (time < drag.leadMotion.end) {
      leadFrame = rootRef.value?.ownerDocument.defaultView?.requestAnimationFrame(drawLeadFrame);
    } else {
      drag.leadMotion = null;
    }
  }

  /**
   * 拖拽模型（官方 `track`）：手指的 swipe 按 UIKit 口径从 25px 死区起算，
   * 轨迹板的从 pan 开始起算；行在本次手势内只停在本侧，永不越过静止。
   */
  function track(move: SnapDragMove): SnapDragTarget | null {
    const drag = dragRef.current;
    if (drag == null) {
      return null;
    }
    const {layout} = drag;
    const sign = physicalSign(layout.side, layout.inlineSign);
    const total = move.total;
    if (!drag.started) {
      // pan 的 began 已经是 claim 点（8px），行从这一刻开始跟随。
      drag.started = true;
      drag.startSign = Math.sign(total * sign) || 1;
      drag.baseTravel = travelNow(layout);
      // The controller catches the existing settle after it receives this
      // first target. Drop the previous landing before that catch.
      pendingMotion = null;
      setState({
        cover: drag.isArmed ? readOptions().sides[layout.side] - 1 : null,
        isArmed: drag.isArmed,
        phase: 'dragging',
        side: layout.side,
      });
    }
    const swipe = drag.isScroll
      ? move.translation * sign
      : total * sign - drag.startSign * SWIPE.hysteresis;
    const raw = Math.max(0, drag.baseTravel + swipe);
    drag.raw = raw;
    // 手指的行停在手指从按下起的位移上：手指下的那部分行跟着手指。
    const held = drag.isScroll
      ? raw
      : Math.max(0, drag.baseTravel + total * sign);
    drag.held = held;
    const isArmed = drag.canConfirm && raw >= drag.confirmAt;
    const flipped = isArmed !== drag.isArmed;
    const fade = reducedMotionFade(rootRef.value);
    const now = performance.now();
    if (flipped) {
      if (!drag.isScroll) {
        const current = drag.leadMotion;
        const from = leadAt(drag, now);
        const velocity = current && now < current.end ? current.curve.velocity((now - current.start) / 1000) : 0;
        drag.lead = isArmed ? Math.max(0, confirmedOffset(layout.rowWidth) - held) : 0;
        const root = rootRef.value;
        const view = root?.ownerDocument.defaultView;
        if (fade == null &&
            typeof view?.requestAnimationFrame === 'function') {
          const curve = solveSpring(toSpring(resolveMotion(root, SWIPE_SETTLE)), {from, to: drag.lead, velocity});
          drag.leadMotion = {curve, start: now, end: now + curve.settleTime(0.25) * 1000};
          leadFrame ??= view.requestAnimationFrame(drawLeadFrame);
        } else {
          drag.leadMotion = null;
          stopLeadFrames();
        }
      }
      drag.isArmed = isArmed;
      drag.wasConfirmed ||= isArmed;
      setState({
        cover: isArmed ? readOptions().sides[layout.side] - 1 : null,
        isArmed,
        phase: 'dragging',
        side: layout.side,
      });
    }
    const travel = drag.isScroll
      ? isArmed ? Math.max(raw, confirmedOffset(layout.rowWidth)) : raw
      : held + leadAt(drag, now);
    const offset = sign * travel;
    if (flipped && (drag.isScroll || fade != null)) {
      drag.dipUntil = fade == null ? undefined : now + fade.duration;
      return {offset, spring: SWIPE_SETTLE};
    }
    if (drag.dipUntil != null && now < drag.dipUntil) return null;
    drag.dipUntil = undefined;
    return {offset};
  }

  /** A finger uses UIKit's thresholds; a trackpad uses shared snap projection. */
  function release(velocity: number, touchRelease = false): void {
    const drag = dragRef.current;
    dragRef.current = null;
    stopLeadFrames();
    if (!drag?.started) return;
    const {layout} = drag;
    const logicalVelocity = velocity * physicalSign(layout.side, layout.inlineSign);
    const behavior = readOptions().behavior;
    const landing = drag.isScroll
      ? drag.isArmed ? 'perform' : resolveSnapPoint({
          points: behavior === 'commit' ? [0] : [0, layout.openWidth],
          position: drag.raw,
          velocity: logicalVelocity,
          flickThreshold: DEFAULT_FLICK_THRESHOLD,
          start: drag.baseTravel,
        }).index === 1 ? 'open' : 'closed'
      : resolveRelease({
          behavior,
          isConfirmed: drag.isArmed,
          openWidth: layout.openWidth,
          travel: drag.held,
          velocity: logicalVelocity,
          wasConfirmed: drag.wasConfirmed,
        });
    const options: SettleOptions = {velocity, touchRelease, spring: drag.isScroll ? undefined : SWIPE_SETTLE};
    if (landing === 'perform') slideOutAndFire(layout, options);
    else if (landing === 'open') settle(layout, 'open', 'resting', options);
    else settle(layout, 'rest', 'idle', options);
  }

  function cancel(): void {
    const drag = dragRef.current;
    dragRef.current = null;
    stopLeadFrames();
    if (!drag?.started) return;
    // Browser cancellation closes an interrupted swipe without firing an action.
    settle(drag.layout, 'rest', 'idle', {
      touchRelease: true,
      spring: drag.isScroll ? undefined : SWIPE_SETTLE,
    });
  }

  // ---------------------------------------------------------------------------
  // 输入：pan（composables/gestures）+ 打开行的触摸点击关闭
  // ---------------------------------------------------------------------------

  /** 最后一次触摸落在打开行最外层条目上的那一侧（官方 `landedOn`）。 */
  let landedOn: SwipeSide | null = null;
  let detachDismissTap: (() => void) | null = null;

  function attachDismissTap(root: HTMLElement): void {
    const tap = new TapGestureRecognizer({
      name: 'item-swipe-dismiss',
      allowedPointerTypes: ['touch'],
      shouldReceiveTouch: (_recognizer, touch) =>
        isSwipeOpen(state.value) &&
        !(touch.target instanceof Element && touch.target.closest('[data-swipe-panel]')),
    });
    const removeListener = tap.addListener(current => {
      if (current.state === 'ended') close('next-frame');
    });
    const detach = getGestureHost(root.ownerDocument).attach(root, tap);
    detachDismissTap = () => {
      removeListener();
      detach();
    };
  }

  /** pan 的 `shouldBegin`：行在移动或该方向有条目时才接管触摸。 */
  function shouldBeginPan(recognizer: {
    totalTranslation: () => {x: number; y: number};
  }): boolean {
    if (state.value.phase === 'held') {
      return false;
    }
    const root = rootRef.value;
    if (root == null || getGestureHost(root.ownerDocument).fingersDown() > 1) {
      return false;
    }
    const inlineSign: 1 | -1 = isRtl(root) ? -1 : 1;
    return (
      Math.abs(presentedXNow()) > AT_REST_PX ||
      readOptions().sides[sideFor(recognizer.totalTranslation().x, inlineSign)] >
        0
    );
  }

  /** pan 的 `shouldReceiveTouch`：记录按在打开行最外层条目上的触摸。 */
  function shouldReceiveSwipeTouch(
    _recognizer: unknown,
    touch: {target: unknown; scrollType?: string},
  ): boolean {
    const current = state.value;
    const target = touch.target;
    landedOn =
      touch.scrollType == null &&
      isSwipeOpen(current) &&
      target instanceof Node &&
      panels[current.side].outer?.contains(target) === true
        ? current.side
        : null;
    return true;
  }

  // ---------------------------------------------------------------------------
  // 生命周期
  // ---------------------------------------------------------------------------

  function attachRoot(): void {
    const root = rootRef.value;
    if (root == null) {
      return;
    }
    attachMotion(root);
    attachDismissTap(root);
  }

  function detachRoot(): void {
    detachDismissTap?.();
    detachDismissTap = null;
  }

  onMounted(attachRoot);

  onBeforeUnmount(() => {
    detachRoot();
    stopLeadFrames();
    stopCloses?.();
    stopCloses = null;
    pendingMotion = null;
    motion?.destroy();
    motion = null;
    const root = rootRef.value;
    if (root != null) {
      setPressHeld(root, false);
      root.style.removeProperty(SWIPE_TRAVEL_PROPERTY);
      root.style.removeProperty(SWIPE_CONFIRM_PROPERTY);
    }
  });

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && isSwipeOpen(state.value)) {
      event.stopPropagation();
      close('next-frame');
    }
  };

  return {
    activateEntry,
    close,
    onKeyDown,
    panelRefs,
    rootRef,
    state,
  };
}
