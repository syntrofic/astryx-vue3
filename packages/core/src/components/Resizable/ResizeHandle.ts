// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Resizable/ResizeHandle.tsx（784 行）
//          + src/Resizable/resizeGesture.ts（397 行，输入部分内联）

/**
 * @file ResizeHandle.ts
 * @input direction / position / isReversed / isDisabled / hasDivider /
 *   isAlwaysVisible / pillPlacement / label / resizable / 默认插槽 / xstyle
 * @output 带 WAI-ARIA separator role 与键盘支持的拖拽手柄：1px 分隔线 +
 *   更宽不可见抓取区 + 悬停可见的 pill 抓握
 * @position 可调整面板之间；布局组件直接消费。
 *
 * 一次拖拽在按下的元素上做 pointer capture，因此经过内嵌 iframe 的移动也能收到。
 * 键盘：方向键 ±10px（Shift ±50px）、Home/End、Enter 折叠/展开；双击同样切换。
 *
 * LayoutPanel 通过注册的手柄交换折叠焦点和瞬时 overshoot。
 */

import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  ref,
  shallowRef,
  useAttrs,
  useSlots,
  watch,
  type CSSProperties,
  type PropType,
  type VNodeChild,
} from 'vue';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {useDevWarning} from '../../composables';
import {useElementRef, type VueRef} from '../../composables/useMergedRefs';
import {registerResizableHandle, setResizablePointerDrag} from './resizablePane';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Resizable/ResizeHandle.generated';
import {
  endResizeAt,
  getCollapseControls,
  getEffectiveMaxPx,
  resizablePropsOf,
  separatorAttributes,
} from './Resizable.model';
import type {
  PillPlacement,
  ResizableDirection,
  ResizableProps,
  ResizableRegion,
  ResizeHandleProps,
} from './Resizable.types';

registerEnglishFallback(english);

/** 方向键一步的像素。 */
export const KEYBOARD_STEP = 10;
/** Shift + 方向键一步的像素。 */
export const KEYBOARD_LARGE_STEP = 50;

/** pill `auto` 的实际放置侧：内容侧，折叠时翻转。 */
function resolveEffectiveSide(
  pillPlacement: PillPlacement,
  isReversed: boolean,
  isCollapsed: boolean,
): 'start' | 'end' | 'center' {
  if (pillPlacement !== 'auto') {
    return pillPlacement;
  }
  const panelSide: 'start' | 'end' = isReversed ? 'end' : 'start';
  if (isCollapsed) {
    return panelSide === 'start' ? 'end' : 'start';
  }
  return panelSide;
}

/** 手势读取的区域状态（官方 `ResizeGestureState`）。 */
interface GestureState {
  size: number;
  isCollapsed: boolean;
  minPx: number;
  maxPx: number;
  snaps: ReadonlyArray<number>;
  collapsedSize: number;
  collapsible: boolean;
}

/** 拖动时把页面光标与选择状态挂在 body 上（官方同款）。 */
function applyBodyDragStyles(isHorizontal: boolean): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.body.style.cursor = isHorizontal ? 'col-resize' : 'row-resize';
  document.body.style.userSelect = 'none';
}

function clearBodyDragStyles(): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
}

/**
 * 吸附点：离当前尺寸 `count` 个点远的方向（+1 增长、-1 收缩）。低于最小值或
 * 高于最大值的点算作该边界；剩余点不足时取最近端点，已在该点则原地。
 */
function adjacentSnapPoint(
  state: GestureState,
  direction: 1 | -1,
  count: number,
): number {
  const points = [
    ...new Set(
      state.snaps.map(p => Math.min(state.maxPx, Math.max(state.minPx, p))),
    ),
  ].sort((a, b) => a - b);
  const {size} = state;
  const ahead =
    direction > 0
      ? points.filter(p => p > size)
      : points.filter(p => p < size).reverse();
  if (ahead.length === 0) {
    return size;
  }
  return ahead[Math.min(count, ahead.length) - 1]!;
}

export const ResizeHandle = defineComponent({
  name: 'AstryxResizeHandle',
  inheritAttrs: false,
  props: {
    direction: {
      type: String as PropType<'horizontal' | 'vertical'>,
      default: 'horizontal',
    },
    position: {
      type: String as PropType<'inline' | 'overlay'>,
      default: 'inline',
    },
    isReversed: {type: Boolean, default: false},
    isDisabled: {type: Boolean, default: false},
    hasDivider: {type: Boolean, default: false},
    isAlwaysVisible: {type: Boolean, default: true},
    pillPlacement: {
      type: String as PropType<PillPlacement>,
      default: 'auto',
    },
    label: {type: String, default: undefined},
    className: {type: String, default: undefined},
    children: {type: [String, Number, Object, Array, Boolean] as PropType<VNodeChild>, default: undefined},
    elementRef: {type: [Object, Function] as PropType<VueRef<HTMLDivElement>>, default: undefined},
    resizable: {
      type: [Object, Function] as PropType<ResizableRegion | ResizableProps>,
      default: undefined,
    },
    xstyle: {type: [Object, Array] as PropType<XStyle>, default: undefined},
  },
  setup(props, {expose}) {
    const attrs = useAttrs();
    const slots = useSlots();
    const t = useComponentTranslator();
    const isHovered = ref(false);
    const isFocused = ref(false);
    const isDragging = ref(false);
    const handleRef = shallowRef<HTMLDivElement | null>(null);
    useElementRef(() => handleRef.value, () => props.elementRef);
    expose({el: handleRef});

    const isHorizontal = computed(() => props.direction === 'horizontal');
    const isOverlay = computed(() => props.position === 'overlay');

    /** 每次输入读取当前的 region props（官方 `useCommittedRef`）。 */
    const region = computed<ResizableProps | undefined>(() =>
      props.resizable == null ? undefined : resizablePropsOf(props.resizable),
    );

    watch([handleRef, region], ([element, current], _previous, onCleanup) => {
      if (!element || !current) return;
      const unregister = registerResizableHandle({
        element,
        region: current,
        axis: () => isHorizontal.value ? 'x' : 'y',
        sign: () => (isHorizontal.value ? rtlMultiplier() : 1) * (props.isReversed ? -1 : 1),
      });
      onCleanup(unregister);
    }, {flush: 'post'});

    /**
     * 拖拽中的幽灵引用：region prop 在手势中途消失也要告诉原区域手势结束。
     */
    let dragRegion: ResizableProps | undefined;

    const stateOf = (regionProps: ResizableProps): GestureState => ({
      collapsedSize: regionProps._collapsedSize ?? 0,
      collapsible: regionProps._collapsible ?? false,
      isCollapsed: regionProps._isCollapsed ?? false,
      maxPx: regionProps._maxSizePx ?? Infinity,
      minPx: regionProps._minSizePx ?? 0,
      size: regionProps._size ?? 0,
      snaps: regionProps._snaps ?? [],
    });

    // 区域自身的折叠/展开（hook 输出才有；手搓 ResizableProps 没有）。
    const collapseControls = computed(() =>
      region.value == null ? undefined : getCollapseControls(region.value),
    );

    function step(delta: number): void {
      const current = region.value;
      if (current == null) {
        return;
      }
      current._onResizeStart();
      current._onResizeMove(delta);
      endResizeAt(current, 0);
    }

    function toggleCollapse(): void {
      const current = region.value;
      if (current == null) {
        return;
      }
      const controls = getCollapseControls(current);
      if (controls != null) {
        if (stateOf(current).isCollapsed) {
          controls.expand();
        } else {
          controls.collapse();
        }
        return;
      }
      const state = stateOf(current);
      step(state.isCollapsed ? state.minPx : -state.size);
    }

    // -------------------------------------------------------------------------
    // 指针拖拽（官方 createResizeGesture 的等价物）
    // -------------------------------------------------------------------------
    let drag: {
      pointerId: number;
      startPos: number;
      rtl: number;
      target: Element | null;
      samples: {x: number; y: number; t: number}[];
    } | null = null;

    const rtlMultiplier = (): number => {
      const element = handleRef.value;
      if (element == null) {
        return 1;
      }
      const view = element.ownerDocument.defaultView;
      return view?.getComputedStyle(element).direction === 'rtl' ? -1 : 1;
    };

    const velocityOf = (): {x: number; y: number} => {
      if (drag == null || drag.samples.length < 2) {
        return {x: 0, y: 0};
      }
      const last = drag.samples[drag.samples.length - 1]!;
      const cutoff = last.t - 100;
      let first = drag.samples[0]!;
      for (let i = drag.samples.length - 1; i >= 0; i--) {
        const sample = drag.samples[i]!;
        if (sample.t < cutoff) {
          break;
        }
        first = sample;
      }
      const dt = (last.t - first.t) / 1000;
      return dt > 0
        ? {x: (last.x - first.x) / dt, y: (last.y - first.y) / dt}
        : {x: 0, y: 0};
    };

    const clearDrag = (): void => {
      const ending = drag;
      drag = null;
      const target = ending?.target;
      if (
        ending != null &&
        target != null &&
        target.hasPointerCapture?.(ending.pointerId) === true
      ) {
        target.releasePointerCapture(ending.pointerId);
      }
      if (ending != null) {
        clearBodyDragStyles();
      }
      isDragging.value = false;
    };

    function pointerDown(event: PointerEvent): void {
      if (props.isDisabled || region.value == null || drag != null) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const current = event.currentTarget as Element | null;
      const target =
        typeof (current as Element | null)?.setPointerCapture === 'function'
          ? current
          : null;
      target?.setPointerCapture?.(event.pointerId);
      const currentRegion = region.value;
      if (currentRegion == null) {
        return;
      }
      dragRegion = currentRegion;
      drag = {
        pointerId: event.pointerId,
        rtl: isHorizontal.value ? rtlMultiplier() : 1,
        samples: [
          {
            t: event.timeStamp || performance.now(),
            x: event.clientX,
            y: event.clientY,
          },
        ],
        startPos: isHorizontal.value ? event.clientX : event.clientY,
        target,
      };
      isDragging.value = true;
      setResizablePointerDrag(currentRegion, true);
      applyBodyDragStyles(isHorizontal.value);
      currentRegion._onResizeStart();
    }

    function pointerMove(event: PointerEvent): void {
      if (drag == null || drag.pointerId !== event.pointerId) {
        return;
      }
      const current = region.value;
      const position = isHorizontal.value ? event.clientX : event.clientY;
      const sign = props.isReversed ? -1 : 1;
      drag.samples.push({
        t: event.timeStamp || performance.now(),
        x: event.clientX,
        y: event.clientY,
      });
      if (drag.samples.length > 20) {
        drag.samples.shift();
      }
      current?._onResizeMove((position - drag.startPos) * drag.rtl * sign);
    }

    function pointerUp(event: PointerEvent): void {
      if (drag?.pointerId !== event.pointerId) {
        return;
      }
      const {x, y} = velocityOf();
      const sign = props.isReversed ? -1 : 1;
      const velocity = (isHorizontal.value ? x : y) * drag.rtl * sign;
      const current = dragRegion ?? region.value;
      clearDrag();
      dragRegion = undefined;
      if (current != null) {
        try {
          endResizeAt(current, velocity);
        } finally {
          setResizablePointerDrag(current, false);
        }
      }
    }

    function pointerCancel(event: PointerEvent): void {
      if (drag?.pointerId !== event.pointerId) {
        return;
      }
      const current = dragRegion ?? region.value;
      clearDrag();
      dragRegion = undefined;
      if (current) {
        current._onResizeCancel?.();
        setResizablePointerDrag(current, false);
      }
    }

    /** 手柄在手势中途消失：释放指针与 body 光标，并告诉区域手势结束。 */
    function interrupt(): void {
      if (drag == null) {
        return;
      }
      const current = dragRegion ?? region.value;
      clearDrag();
      dragRegion = undefined;
      if (current) {
        current._onResizeCancel?.();
        setResizablePointerDrag(current, false);
      }
    }

    // -------------------------------------------------------------------------
    // 键盘（官方 resizeGesture.keyDown）
    // -------------------------------------------------------------------------
    function keyDown(event: KeyboardEvent): void {
      if (props.isDisabled || region.value == null) {
        return;
      }
      // 只有按键映射生效：普通键，或 Shift+方向键。其它带修饰键的键属于浏览器
      // （前进/后退、滚到顶/底）与应用快捷键，放行。
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.shiftKey && !event.key.startsWith('Arrow'))
      ) {
        return;
      }
      const state = stateOf(region.value);
      const sign = props.isReversed ? -1 : 1;
      const keyStep = event.shiftKey ? KEYBOARD_LARGE_STEP : KEYBOARD_STEP;
      const rtl = isHorizontal.value ? rtlMultiplier() : 1;
      const grows = (key: string): boolean =>
        (key === 'ArrowRight' || key === 'ArrowDown'
          ? 1
          : key === 'ArrowLeft' || key === 'ArrowUp'
            ? -1
            : 0) *
          (isHorizontal.value ? rtl : 1) *
          sign >
        0;

      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'ArrowLeft':
        case 'ArrowUp': {
          event.preventDefault();
          if (state.isCollapsed) {
            // 折叠面板只响应增长方向；打开到最小值 + 一步，或折叠阈值。
            if (grows(event.key)) {
              step(Math.max(state.minPx + keyStep, state.collapsedSize));
            }
            break;
          }
          if (state.snaps.length > 0) {
            step(
              adjacentSnapPoint(
                state,
                grows(event.key) ? 1 : -1,
                event.shiftKey ? 2 : 1,
              ) - state.size,
            );
            break;
          }
          const grow =
            event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
          step(grow * keyStep * (isHorizontal.value ? rtl : 1) * sign);
          break;
        }
        case 'Home': {
          event.preventDefault();
          step(state.minPx - state.size);
          break;
        }
        case 'End': {
          event.preventDefault();
          // 只有配置的最大值才是区域的极限；无界区域的替身范围不是 End 的目标。
          if (state.maxPx !== Infinity) {
            step(state.maxPx - state.size);
          }
          break;
        }
        case 'Enter': {
          event.preventDefault();
          if (state.collapsible) {
            toggleCollapse();
          }
          break;
        }
      }
    }

    function doubleClick(): void {
      if (props.isDisabled || region.value == null) {
        return;
      }
      if (!stateOf(region.value).collapsible) {
        return;
      }
      toggleCollapse();
    }

    // -------------------------------------------------------------------------
    // ARIA / 渲染
    // -------------------------------------------------------------------------
    const label = computed(() =>
      props.label ?? t('@astryx.resizable.handle.label'),
    );
    const isCollapsed = computed(() => region.value?._isCollapsed ?? false);
    const effectiveSide = computed(() =>
      resolveEffectiveSide(props.pillPlacement, props.isReversed, isCollapsed.value),
    );
    const paneLength = computed(() => {
      const size = region.value?._size;
      if (isCollapsed.value || size == null || size <= 0) {
        return undefined;
      }
      return size;
    });
    const isInteracting = computed(() => isHovered.value || isFocused.value);

    const regionDirection = computed<ResizableDirection | undefined>(
      () => region.value?._direction,
    );
    useDevWarning(
      'ResizeHandle',
      computed(
        () =>
          `direction="${props.direction}" but its useResizable region is ` +
          `"${String(regionDirection.value)}". They must match: the hook ` +
          'measures one axis and the handle drags the other.',
      ),
      computed(
        () =>
          regionDirection.value != null &&
          regionDirection.value !== props.direction,
      ),
    );

    const aria = computed(() => {
      const current = region.value;
      const sizeNow = current?._size;
      const minNow = current?._minSizePx;
      const effectiveMax =
        current == null
          ? undefined
          : (getEffectiveMaxPx(current) ??
            (current._maxSizePx !== Infinity ? current._maxSizePx : undefined));
      return separatorAttributes({
        direction: props.direction,
        isDisabled: props.isDisabled,
        value:
          current == null || sizeNow == null || minNow == null
            ? undefined
            : {
                collapsedText: t('@astryx.resizable.collapsed'),
                isCollapsed: current._isCollapsed,
                maxPx: effectiveMax,
                minPx: minNow,
                size: sizeNow,
              },
      });
    });

    function hitAreaProps(): Record<string, unknown> {
      const classes = ['astryx-resize-handle__hit-area'];
      classes.push(
        isHorizontal.value
          ? 'astryx-resize-handle__hit-area--horizontal'
          : 'astryx-resize-handle__hit-area--vertical',
      );
      classes.push(
        isHorizontal.value
          ? 'astryx-resize-handle__hit-area--center-inline'
          : 'astryx-resize-handle__hit-area--center-block',
      );
      if (isOverlay.value) {
        classes.push(
          isHorizontal.value
            ? 'astryx-resize-handle__hit-area--within-handle-x'
            : 'astryx-resize-handle__hit-area--within-handle-y',
        );
      }
      if (props.isDisabled) {
        classes.push('astryx-resize-handle--disabled');
      }
      const style: CSSProperties = {};
      if (!isOverlay.value && paneLength.value != null) {
        // 官方 dynamicStyles.hitAreaLengthX/Y：「类 + 内联变量」形态（ADR-4）。
        (style as Record<string, string>)['--astryx-resize-handle-pane-length'] =
          `${paneLength.value}px`;
      }
      return {
        class: classes,
        onLostPointercapture: pointerCancel,
        onPointercancel: pointerCancel,
        onPointerdown: (event: PointerEvent) => {
          if (!props.isDisabled) {
            pointerDown(event);
          }
        },
        onPointerenter: () => {
          isHovered.value = true;
        },
        onPointerleave: () => {
          if (!isDragging.value) {
            isHovered.value = false;
          }
        },
        onPointermove: pointerMove,
        onPointerup: pointerUp,
        style,
      };
    }

    function pillProps(): Record<string, unknown> {
      const classes = ['astryx-resize-handle__pill'];
      classes.push(
        isHorizontal.value
          ? 'astryx-resize-handle__pill--horizontal'
          : 'astryx-resize-handle__pill--vertical',
      );
      classes.push(
        isHorizontal.value
          ? 'astryx-resize-handle__pill--grab-horizontal'
          : 'astryx-resize-handle__pill--grab-vertical',
      );
      if (effectiveSide.value === 'center') {
        classes.push('astryx-resize-handle__pill--center');
      } else if (isHorizontal.value) {
        classes.push(
          effectiveSide.value === 'start'
            ? 'astryx-resize-handle__pill--offset-start-x'
            : 'astryx-resize-handle__pill--offset-end-x',
        );
      } else {
        classes.push(
          effectiveSide.value === 'start'
            ? 'astryx-resize-handle__pill--offset-start-y'
            : 'astryx-resize-handle__pill--offset-end-y',
        );
      }
      classes.push(
        props.isAlwaysVisible
          ? 'astryx-resize-handle__pill--visible'
          : 'astryx-resize-handle__pill--hidden',
      );
      if (!props.isAlwaysVisible && effectiveSide.value !== 'center') {
        classes.push(
          isHorizontal.value
            ? effectiveSide.value === 'start'
              ? 'astryx-resize-handle__pill--bridge-right'
              : 'astryx-resize-handle__pill--bridge-left'
            : effectiveSide.value === 'start'
              ? 'astryx-resize-handle__pill--bridge-down'
              : 'astryx-resize-handle__pill--bridge-up',
        );
      }
      if (isInteracting.value && !isDragging.value) {
        classes.push('astryx-resize-handle__pill--hover');
      }
      if (isDragging.value) {
        classes.push('astryx-resize-handle__pill--active');
      }
      if (props.isDisabled) {
        classes.push('astryx-resize-handle--disabled');
      }
      const themed = themeProps('resize-handle-pill');
      return {
        'class': [themed.class, ...classes],
        onLostPointercapture: pointerCancel,
        onPointercancel: pointerCancel,
        onPointerdown: (event: PointerEvent) => {
          if (!props.isDisabled) {
            pointerDown(event);
          }
        },
        onPointerenter: () => {
          isHovered.value = true;
        },
        onPointerleave: () => {
          if (!isDragging.value) {
            isHovered.value = false;
          }
        },
        onPointermove: pointerMove,
        onPointerup: pointerUp,
      };
    }

    const rootBindings = computed<Record<string, unknown>>(() => {
      const out: Record<string, unknown> = {};
      const RESERVED = new Set([
        'class',
        'style',
        'onKeydown',
        'onKeyDown',
        'onDblclick',
        'onDoubleClick',
        'onFocus',
        'onBlur',
      ]);
      for (const [key, value] of Object.entries(attrs)) {
        if (RESERVED.has(key)) continue;
        out[key] = value;
      }
      const themed = themeProps('resize-handle');
      const classes = ['astryx-resize-handle'];
      if (isOverlay.value) {
        classes.push('astryx-resize-handle--overlay');
        if (isHorizontal.value) {
          classes.push('astryx-resize-handle--overlay-horizontal');
          if (paneLength.value != null) {
            classes.push('astryx-resize-handle--overlay-short-pane-horizontal');
          }
        } else {
          classes.push('astryx-resize-handle--overlay-vertical');
          if (paneLength.value != null) {
            classes.push('astryx-resize-handle--overlay-short-pane-vertical');
          }
        }
      } else {
        classes.push(
          isHorizontal.value
            ? 'astryx-resize-handle--horizontal'
            : 'astryx-resize-handle--vertical',
        );
        if (!props.hasDivider) {
          classes.push(
            isHorizontal.value
              ? 'astryx-resize-handle--no-divider-horizontal'
              : 'astryx-resize-handle--no-divider-vertical',
          );
        } else if (isInteracting.value && !isDragging.value) {
          classes.push('astryx-resize-handle--hover');
        }
        if (props.hasDivider && isDragging.value) {
          classes.push('astryx-resize-handle--active');
        }
      }
      if (props.isDisabled) {
        classes.push('astryx-resize-handle--disabled');
      }
      const callerClass = (attrs as Record<string, unknown>).class;
      out.class = cx(themed.class, ...classes, props.className, callerClass as never);
      const style = toStyle(
        props.xstyle,
        (attrs as Record<string, unknown>).style as XStyle,
      );
      if (style != null) {
        out.style = style;
      }
      out.role = 'separator';
      out['aria-orientation'] = aria.value['aria-orientation'];
      out['aria-valuenow'] = aria.value['aria-valuenow'];
      out['aria-valuemin'] = aria.value['aria-valuemin'];
      out['aria-valuemax'] = aria.value['aria-valuemax'];
      out['aria-valuetext'] = aria.value['aria-valuetext'];
      out['aria-disabled'] = aria.value['aria-disabled'];
      out.tabindex = aria.value.tabIndex;
      out['aria-label'] = label.value;
      out['data-resizing'] = isDragging.value || undefined;
      out.onDblclick = () => doubleClick();
      out.onFocus = () => {
        isFocused.value = true;
      };
      out.onBlur = () => {
        isFocused.value = false;
      };
      const callerKeyDown = (attrs as Record<string, unknown>).onKeyDown;
      out.onKeydown = (event: KeyboardEvent) => {
        if (typeof callerKeyDown === 'function') {
          (callerKeyDown as (event: KeyboardEvent) => void)(event);
        }
        if (!props.isDisabled) {
          keyDown(event);
        }
      };
      out.ref = (element: Element | null) => {
        handleRef.value = element as HTMLDivElement | null;
      };
      return out;
    });

    onBeforeUnmount(interrupt);

    return () => {
      const children: VNodeChild[] = [
        h('div', hitAreaProps()),
        slots.default?.() ?? props.children ?? h('div', pillProps()),
      ];
      return h('div', rootBindings.value, children);
    };
  },
});

export default ResizeHandle;

export type {ResizeHandleProps, PillPlacement};
