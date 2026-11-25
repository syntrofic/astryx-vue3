<template>
  <div
    ref="rootEl"
    v-bind="theme"
    :class="[rootClasses, props.className]"
    :style="[sizingStyle, toStyle(props.xstyle)]"
    :role="region.role"
    :aria-label="region.ariaLabel"
    :inert="isConcealed ? true : undefined"
    :aria-hidden="isConcealed ? 'true' : undefined">
    <slot />
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {resizablePropsOf} from '../Resizable';
import {getCollapseControls} from '../Resizable/Resizable.model';
import {
  closingPaneSlide, handleForResizablePane, isResizablePointerDrag, paneCloseRelease, registerClosingPaneSlide,
  registerResizablePane, resizeHandleBeside, shownSizeReader,
} from '../Resizable/resizablePane';
import {
  createAnimatedLayout, holdLayoutEdge, playLayoutEdge, reportLayoutChange,
  type LayoutEdge, type LayoutEdgeHold, type LayoutEdgeMotion,
} from '../../motion/animatedLayout';
import {moveFocusLeftBehind, noteFocusWithin} from '../../utils/focusReturn';
import {trackInteractionModalityIn} from '../../utils/interactionModality';
import {themeReducesMotion} from '../../motion/themeReducesMotion';
import type {LayoutPanelProps} from './LayoutPanel.types';
import {useLayoutArea, useLayoutSlots} from './contexts';
import {classes, layoutStyleKey, spacingKey} from './layoutStyles';

/**
 * LayoutPanel — Layout start/end 槽位的侧面板（导航、设置、详情检查器）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Layout/LayoutPanel.tsx`（421 行）。
 * DOM：单根 div，无额外包裹；role/aria-label 语义与 LayoutContent 相同。
 *
 * 区域拥有宽度、展开和折叠。面板折叠时先把焦点交给 ResizeHandle，再置 inert。
 */
defineOptions({name: 'LayoutPanel', inheritAttrs: true});

const props = withDefaults(defineProps<LayoutPanelProps>(), {
  hasDivider: false,
  isScrollable: true,
});

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
const area = useLayoutArea();
const slots = useLayoutSlots();
const overflows = ref(false);

let observer: ResizeObserver | null = null;
onMounted(() => {
  const el = rootEl.value;
  if (el == null || !props.isScrollable || props.role != null) return;
  if (typeof ResizeObserver === 'undefined') return;
  const update = () => {
    overflows.value = el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth;
  };
  observer = new ResizeObserver(update);
  observer.observe(el);
  update();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

/** `resizable` 的 props（官方 `resizablePropsOf`；region 与 props 两种形态）。 */
const resizableProps = computed(() =>
  props.resizable == null
    ? undefined
    : resizablePropsOf(props.resizable),
);
/** 有 resizable 时宽度由 hook 驱动，`width` 忽略。 */
const effectiveWidth = computed(() =>
  resizableProps.value != null ? resizableProps.value._size : props.width,
);
const isZeroWidth = computed(() => effectiveWidth.value === 0);
const adjacentHandle = computed(() => resizeHandleBeside(rootEl.value, area.value));
const paneRegion = computed(() => {
  const current = resizableProps.value ?? adjacentHandle.value?.region;
  return current && getCollapseControls(current) ? current : undefined;
});
watch([rootEl, paneRegion], ([pane, current], _previous, onCleanup) => {
  if (!pane || !current) return;
  const unlend = registerResizablePane(current, pane);
  const stopModality = trackInteractionModalityIn(pane.ownerDocument);
  onCleanup(() => { unlend(); stopModality(); });
}, {flush: 'post'});

const isRegionCollapsed = computed(() =>
  (resizableProps.value ?? paneRegion.value)?._isCollapsed ?? false,
);
const isSettledCollapsed = ref(false);
const isConcealed = computed(() => isRegionCollapsed.value && isSettledCollapsed.value);
let pendingFocus: ReturnType<typeof noteFocusWithin> = null;
watch(isRegionCollapsed, collapsed => {
  if (collapsed) pendingFocus = noteFocusWithin(rootEl.value);
  else {
    pendingFocus = null;
    isSettledCollapsed.value = false;
  }
}, {flush: 'sync'});
watch(isRegionCollapsed, collapsed => {
  if (!collapsed) return;
  const pane = rootEl.value;
  const handle = pane ? handleForResizablePane(pane, paneRegion.value) : undefined;
  moveFocusLeftBehind(pendingFocus, handle?.element, pane, {preventScroll: true});
  pendingFocus = null;
  isSettledCollapsed.value = true;
}, {flush: 'post', immediate: true});

const layout = createAnimatedLayout(() => rootEl.value?.parentElement ?? null);
const change = reportLayoutChange(layout, () => rootEl.value);
const edge = (): LayoutEdge => area.value === 'end' ? 'inline-start' : 'inline-end';
let pendingEdge: LayoutEdgeHold | null = null;
let pendingHandle: {element: HTMLElement; readShown: () => number} | null = null;
let edgeMotion: LayoutEdgeMotion | null = null;
let clearClosingSlide: (() => void) | undefined;
watch(isZeroWidth, collapsed => {
  const pane = rootEl.value;
  const current = paneRegion.value;
  if (!pane || !current) return;
  const release = collapsed ? paneCloseRelease(current) : undefined;
  const shown = release?.shown ?? (!collapsed ? closingPaneSlide(current)?.shown() : undefined) ??
    edgeMotion?.shown()?.extent ?? null;
  clearClosingSlide?.();
  clearClosingSlide = undefined;
  edgeMotion?.end();
  edgeMotion = null;
  pendingEdge?.swap?.copy.remove();
  pendingEdge = null;
  pendingHandle = null;
  if (!collapsed && isResizablePointerDrag(current)) return;
  pendingEdge = holdLayoutEdge(layout, pane, {edge: edge(), shown});
  const handle = adjacentHandle.value;
  if (pendingEdge && handle?.region === current) {
    pendingHandle = {
      element: handle.element,
      readShown: shownSizeReader(pane, handle.element, edge(), pendingEdge.extent),
    };
  }
  change.measureBefore();
  release?.measured();
}, {flush: 'sync'});
function scriptMotions(element: Element): Animation[] {
  return (element.getAnimations?.() ?? []).filter(
    motion => !('transitionProperty' in motion) && !('animationName' in motion),
  );
}

function siblingGlides(element: Element): Animation[] {
  return scriptMotions(element).filter(motion =>
    (motion.effect as KeyframeEffect | null)?.getKeyframes?.().some(frame => frame.translate !== undefined),
  );
}

watch(isZeroWidth, collapsed => {
  const hold = pendingEdge;
  const handle = pendingHandle;
  pendingEdge = null;
  pendingHandle = null;
  if (!hold) return;
  const pane = rootEl.value;
  const siblings = Array.from(pane?.parentElement?.children ?? []).filter(element => element !== pane);
  const before = new Set(siblings.flatMap(siblingGlides));
  change.animate();
  edgeMotion = playLayoutEdge(hold, pane, layout, {edge: edge()});
  const current = paneRegion.value;
  if (!collapsed || !pane || !current || themeReducesMotion(pane) ||
      pane.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true) {
    return;
  }
  const copy = hold.swap?.copy;
  const closing = edgeMotion;
  queueMicrotask(() => {
    if (edgeMotion !== closing || paneRegion.value !== current || !isZeroWidth.value) return;
    const owned = [
      ...(copy ? scriptMotions(copy) : []),
      ...siblings.flatMap(siblingGlides).filter(motion => !before.has(motion)),
    ];
    const readShown = handle && siblingGlides(handle.element).some(motion => owned.includes(motion))
      ? handle.readShown : undefined;
    if (owned.length > 0) {
      clearClosingSlide = registerClosingPaneSlide(
        current, closing, owned, readShown,
      );
    }
  });
}, {flush: 'post'});
onBeforeUnmount(() => {
  clearClosingSlide?.();
  pendingEdge?.swap?.copy.remove();
  edgeMotion?.end();
  edgeMotion = null;
});

const hasRole = computed(() => props.role != null);
const isGroup = computed(
  () => !hasRole.value && props.isScrollable && !isZeroWidth.value && overflows.value,
);
const region = computed(() => ({
  role: props.role ?? (isGroup.value ? ('group' as const) : undefined),
  ariaLabel: props.label ?? (isGroup.value ? 'Content' : undefined),
}));

const isStartPanel = computed(() => area.value === 'start');
const isEndPanel = computed(() => area.value === 'end');
const isZeroPadding = computed(() => props.padding === 0);
const shouldCollapseSpacing = computed(
  () =>
    !props.hasDivider &&
    !isZeroPadding.value &&
    props.padding == null &&
    !isZeroWidth.value,
);

const theme = computed(() => themeProps('layout-panel'));

const sizingStyle = computed(() =>
  effectiveWidth.value != null
    ? {
        '--astryx-layout-panel-width':
          typeof effectiveWidth.value === 'number' ? `${effectiveWidth.value}px` : effectiveWidth.value,
      }
    : undefined,
);

const rootClasses = computed(() => {
  const s = slots.value;
  return classes(
    layoutStyleKey('panel'),
    effectiveWidth.value != null && layoutStyleKey('LayoutPanel.dynamicStyles.sizing'),
    isStartPanel.value && !isZeroPadding.value && props.padding == null && layoutStyleKey('startPanel'),
    isEndPanel.value && !isZeroPadding.value && props.padding == null && layoutStyleKey('endPanel'),
    !s.hasHeader &&
      !isZeroPadding.value &&
      props.padding == null &&
      layoutStyleKey('LayoutPanel.styles.noHeader'),
    !s.hasFooter &&
      !isZeroPadding.value &&
      props.padding == null &&
      layoutStyleKey('LayoutPanel.styles.noFooter'),
    props.isScrollable && layoutStyleKey('LayoutPanel.styles.scrollable'),
    isZeroPadding.value && layoutStyleKey('LayoutPanel.styles.fullBleed'),
    props.padding != null && layoutStyleKey(`paddingStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingInlineVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockStartVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`containerPaddingBlockEndVarStyles.${spacingKey(props.padding)}`),
    props.hasDivider && isStartPanel.value && layoutStyleKey('dividerEnd'),
    props.hasDivider && isEndPanel.value && layoutStyleKey('dividerStart'),
    shouldCollapseSpacing.value && isStartPanel.value && layoutStyleKey('collapseEnd'),
    shouldCollapseSpacing.value && isEndPanel.value && layoutStyleKey('collapseStart'),
    isZeroWidth.value && layoutStyleKey('zeroWidth'),
    layoutStyleKey('containerBlockBleedStyles.publish'),
  );
});

defineExpose({el: rootEl});
</script>
