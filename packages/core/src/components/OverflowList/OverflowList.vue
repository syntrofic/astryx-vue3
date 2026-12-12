<template>
  <RenderList />
</template>

<script setup lang="ts">
import {
  Comment,
  Fragment,
  cloneVNode,
  createTextVNode,
  h,
  isVNode,
  shallowRef,
  useAttrs,
  useSlots,
  type CSSProperties,
  type VNode,
  type VNodeChild,
} from 'vue';
import {useOverflowInternal} from '../../composables/useOverflow';
import {themeProps, toStyle, type XStyle} from '../../utils';
import type {OverflowListProps, OverflowItem} from './OverflowList.types';

defineOptions({name: 'OverflowList', inheritAttrs: false});

const props = withDefaults(defineProps<OverflowListProps>(), {
  gap: 2,
  minVisibleItems: 0,
  collapseFrom: 'end',
  behavior: 'observeSelf',
});

const slots = useSlots();
const attrs = useAttrs();
const rootEl = shallowRef<HTMLElement | null>(null);
let currentItems: OverflowItem[] = [];
let lastReported: Array<{index: number; key: VNode['key']}> = [];

function overflowAt(visibleCount: number): OverflowItem[] {
  return props.collapseFrom === 'end'
    ? currentItems.slice(visibleCount)
    : currentItems.slice(0, currentItems.length - visibleCount);
}

function reportOverflow(visibleCount: number): void {
  const notify = props.onOverflowChange;
  if (notify == null) return;
  const dropped = overflowAt(visibleCount);
  if (dropped.length === lastReported.length && dropped.every((item, position) =>
    item.index === lastReported[position]?.index && item.child.key === lastReported[position]?.key,
  )) return;
  lastReported = dropped.map(({child, index}) => ({index, key: child.key}));
  notify(dropped);
}

const {containerRef, measureRef, visibleCount, hasMeasured, rowHeight, inlineBounds, remeasure} =
  useOverflowInternal(
    () => currentItems.length,
    () => ({
      minVisibleItems: props.minVisibleItems,
      maxVisibleItems: props.maxVisibleItems,
      maxRows: props.maxRows,
      collapseFrom: props.collapseFrom,
      behavior: props.behavior,
    }),
    {
      tracksRows: () => (props.maxRows ?? 1) > 1,
      tracksInlineBounds: () => (props.maxRows ?? 1) <= 1,
      gapToken: () => gapToken(),
      onMeasure: reportOverflow,
    },
  );

function gapToken(): string {
  return `var(--spacing-${String(props.gap).replace('.', '-')})`;
}

function htmlElement(value: unknown): HTMLElement | null {
  if (!value || typeof value !== 'object' || !('ownerDocument' in value)) return null;
  const candidate = value as Element;
  const ElementConstructor = candidate.ownerDocument?.defaultView?.HTMLElement;
  return ElementConstructor && candidate instanceof ElementConstructor ? candidate : null;
}

function setRoot(el: unknown): void {
  rootEl.value = htmlElement(el);
  containerRef(rootEl.value);
}

function setMeasurement(el: unknown): void {
  measureRef(htmlElement(el));
}

function flatten(content: VNodeChild): VNode[] {
  if (Array.isArray(content)) return content.flatMap(flatten);
  if (isVNode(content)) {
    if (content.type === Comment) return [];
    if (content.type === Fragment && Array.isArray(content.children)) return content.children.flatMap(flatten);
    return [content];
  }
  return typeof content === 'string' || typeof content === 'number' ? [createTextVNode(String(content))] : [];
}

function renderIndicator(items: OverflowItem[]): VNode[] {
  return flatten(slots.overflow != null ? slots.overflow({items}) : props.overflowRenderer?.(items));
}

function measurementCopy(child: VNode): VNode {
  const copy = cloneVNode(child);
  copy.ref = null;
  // Each measured item owns a box, including fragments and plain text.
  return h('div', {key: child.key ?? undefined, class: 'astryx-overflow-list__measure-item'}, [copy]);
}

function RenderList() {
  currentItems = flatten(slots.default?.() ?? props.children)
    .map((child, index) => ({child, index, key: child.key}));
  // Slot output is sampled during render. Measuring the rendered copy afterwards
  // catches keyed changes even when the row's outside dimensions are identical.
  remeasure();
  const itemCount = currentItems.length;
  const count = hasMeasured.value ? Math.min(visibleCount.value, itemCount) : itemCount;
  const hasOverflow = count < itemCount;
  const visible = props.collapseFrom === 'end'
    ? currentItems.slice(0, count)
    : currentItems.slice(itemCount - count);
  const measuredIndicator = renderIndicator(currentItems);
  const actualIndicator = hasOverflow ? renderIndicator(overflowAt(count)) : [];
  const gapClass = `astryx-overflow-list__${String(props.gap).replace('.', '-')}`;
  const multiRow = (props.maxRows ?? 1) > 1;
  const bounds = inlineBounds.value;
  const hasBounds = !multiRow && bounds.rendered > 0;
  const limitHeight = multiRow && props.maxRows != null && rowHeight.value > 0;
  const dynamicStyle: CSSProperties = {};
  if (hasBounds) {
    dynamicStyle['--astryx-overflow-list-min-width'] = `${Math.min(bounds.collapsed, bounds.rendered) + bounds.chrome}px`;
    if (bounds.inFlexRow) dynamicStyle['--astryx-overflow-list-width'] = `${bounds.rendered + bounds.chrome}px`;
  }
  if (limitHeight && props.maxRows != null) {
    dynamicStyle['--astryx-overflow-list-max-height'] =
      `calc(${rowHeight.value}px * ${props.maxRows} + ${gapToken()} * ${props.maxRows - 1})`;
  }
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const themed = themeProps('overflow-list');
  const style = toStyle(Object.keys(dynamicStyle).length > 0 ? dynamicStyle : undefined,
    props.xstyle, props.style, callerStyle as XStyle);

  return [
    h('div', {
      ref: setMeasurement,
      'data-astryx-measure-copy': '',
      'aria-hidden': 'true',
      inert: true,
      class: ['astryx-overflow-list__measure-container', gapClass],
    }, [
      ...currentItems.map(({child}) => measurementCopy(child)),
      ...(measuredIndicator.length > 0
        ? [h('div', {key: 'measurement-indicator', class: 'astryx-overflow-list__measure-indicator'}, measuredIndicator)]
        : []),
    ]),
    h('div', {
      ...rest,
      ...themed,
      ref: setRoot,
      class: [
        themed.class,
        multiRow ? 'astryx-overflow-list__container-multi-row' : 'astryx-overflow-list__container',
        gapClass,
        hasBounds && 'astryx-overflow-list__floor',
        hasBounds && bounds.inFlexRow && 'astryx-overflow-list__preferred',
        props.behavior === 'observeParent' && hasOverflow && 'astryx-overflow-list__fill-parent',
        limitHeight && 'astryx-overflow-list__height',
        props.className,
        callerClass,
      ],
      ...(style == null ? {} : {style}),
    }, [
      ...(props.collapseFrom === 'start' ? actualIndicator : []),
      ...visible.map(({child}) => cloneVNode(child)),
      ...(props.collapseFrom === 'end' ? actualIndicator : []),
    ]),
  ];
}

defineExpose({el: rootEl, refresh: remeasure});
</script>

<style>
@layer astryx-base {
  /* src/OverflowList/OverflowList.tsx :: 0 */
  .astryx-overflow-list__0 {
    gap: var(--spacing-0);
  }

  /* src/OverflowList/OverflowList.tsx :: 1 */
  .astryx-overflow-list__1 {
    gap: var(--spacing-1);
  }

  /* src/OverflowList/OverflowList.tsx :: 2 */
  .astryx-overflow-list__2 {
    gap: var(--spacing-2);
  }

  /* src/OverflowList/OverflowList.tsx :: 3 */
  .astryx-overflow-list__3 {
    gap: var(--spacing-3);
  }

  /* src/OverflowList/OverflowList.tsx :: 4 */
  .astryx-overflow-list__4 {
    gap: var(--spacing-4);
  }

  /* src/OverflowList/OverflowList.tsx :: 5 */
  .astryx-overflow-list__5 {
    gap: var(--spacing-5);
  }

  /* src/OverflowList/OverflowList.tsx :: 6 */
  .astryx-overflow-list__6 {
    gap: var(--spacing-6);
  }

  /* src/OverflowList/OverflowList.tsx :: 8 */
  .astryx-overflow-list__8 {
    gap: var(--spacing-8);
  }

  /* src/OverflowList/OverflowList.tsx :: 10 */
  .astryx-overflow-list__10 {
    gap: var(--spacing-10);
  }

  /* src/OverflowList/OverflowList.tsx :: container */
  .astryx-overflow-list__container {
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: nowrap;
    min-width: 0;
  }

  /* src/OverflowList/OverflowList.tsx :: containerMultiRow */
  .astryx-overflow-list__container-multi-row {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    overflow: hidden;
    white-space: normal;
    min-width: 0;
  }

  /* src/OverflowList/OverflowList.tsx :: fillParent */
  .astryx-overflow-list__fill-parent {
    width: 100%;
  }

  /* src/OverflowList/OverflowList.tsx :: measureContainer */
  .astryx-overflow-list__measure-container {
    position: absolute;
    visibility: hidden;
    height: 0;
    overflow: hidden;
    display: flex;
    align-items: center;
    white-space: nowrap;
    pointer-events: none;
  }

  /* src/OverflowList/OverflowList.tsx :: measureIndicator */
  .astryx-overflow-list__measure-item {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  .astryx-overflow-list__measure-indicator {
    display: inline-flex;
  }

  /* src/OverflowList/OverflowList.tsx :: floor */
  .astryx-overflow-list__floor {
    min-width: var(--astryx-overflow-list-min-width);
  }

  /* src/OverflowList/OverflowList.tsx :: preferred */
  .astryx-overflow-list__preferred {
    width: var(--astryx-overflow-list-width);
    max-width: 100%;
    flex-shrink: 1000000;
  }

  /* src/OverflowList/OverflowList.tsx :: 0.5 */
  .astryx-overflow-list__0-5 {
    gap: var(--spacing-0-5);
  }

  /* src/OverflowList/OverflowList.tsx :: 1.5 */
  .astryx-overflow-list__1-5 {
    gap: var(--spacing-1-5);
  }

  /* 官方 multiRowHeight.height(maxRows, rowHeight, gap) 动态样式：
     内联 --astryx-overflow-list-max-height（rowHeight 由运行时测得）。 */
  .astryx-overflow-list__height {
    max-height: var(--astryx-overflow-list-max-height);
  }
}
</style>
