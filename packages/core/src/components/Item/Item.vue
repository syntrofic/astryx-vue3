<template>
  <component :is="rootTag" :ref="setRootEl" v-bind="rootBindings" :data-testid="getDataTestId(props)">
    <ItemInner />
    <!-- 滑动面板：脱离文档流的根子节点，行本身不增加元素。 -->
    <component
      :is="swipeLayer.component"
      v-if="swipeLayer != null"
      v-bind="swipeLayer.props"
    />
    <DeprecatedSwipeLayer
      v-else-if="hasDeprecatedSwipe && isMounted"
      :onBridge="setSwipeBridge"
      :leading="deprecatedLeading"
      :trailing="deprecatedTrailing"
      :behavior="swipeBehavior ?? 'reveal'"
    />
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Item/Item.tsx（1156 行）

/**
 * @file Item.vue
 * @input props: as / marker / startContent / label / description / endContent /
 *   align / density / labelLines / descriptionLines / layout / onClick /
 *   interactiveEl（官方 interactiveRef）/ href / target / rel / isHighlighted /
 *   isSelected / isDisabled / swipe / swipeActions / swipeBehavior / xstyle
 *   slots: marker / startContent / label / description / endContent（内容优先，
 *   props 作为 parity/模板简写）
 * @output 行布局原语：`<div class="astryx-item" data-density data-align …>`，
 *   按官方结构渲染 marker → startContent → 标签/描述（隐形 button/anchor 或
 *   纯 span）→ endContent → trailing；交互行展开 `data-astryx-pressable`。
 * @position 列表/菜单行的共同上游。官方被 CheckboxListItem / RadioListItem /
 *   ListItem / DropdownMenuItem(…RadioItem/…CheckboxItem/…SubMenu) /
 *   SelectorOption 组合；Vue 版这些组件目前内联复刻行布局，待 Lead 安排改为
 *   复用本组件（见 README「复用清单」）。
 *
 * 行为逐条对齐官方：
 * - 行布局：根 flex + start/end 槽 + 标签/描述堆叠或 inline；`align` 的
 *   center/start/first-line（first-line 用零宽 strut 基线居中，纯 CSS 无测量）；
 * - labelLines/descriptionLines：单行省略或多行 `-webkit-line-clamp`
 *   （镜像官方「类 + 内联自定义属性」形态，ADR-4）；
 * - `as` 多态：HTML 标签，或组件（组件 + href 时根元素即链接，地址落在根上）；
 * - 交互：onClick → 不可见 `<button>`；href → 不可见 `<a>`（经 LinkProvider /
 *   自定义 link 组件）；`interactiveEl` → 委托模式（不渲染第二个 tab 停点，
 *   表面点击代理给嵌套控件）；`role` → 父级持有键盘访问，onClick 直接落根元素；
 * - 点击/键盘委托：表面点击忽略嵌套交互元素（官方 INTERACTIVE_SELECTORS），
 *   禁用按钮用 aria-disabled + 点击/Enter/Space 拦截；
 * - 选中：role 允许时 `aria-selected`，否则回退 `aria-current="true"`；交互行的
 *   标记移到获得焦点的元素上；委托模式下写到嵌套控件（`aria-current`）；
 * - `data-*` 反射：`themeProps('item', {density, align, highlighted, selected,
 *   disabled})` 逐字符一致。
 *
 * TEMP-PENDING（详见 README / docs/parity/Item.md）：
 * - Swipe 的**手势曲线/触控板滚动**：面板、桥接、服务门、服务端输出已接线
 *   （`components/Swipe/`），手势与动画为最小等价（见 docs/parity/Swipe.md）；
 * - useClickableContainer 的共享子集（`composables/useClickableContainer.ts`）；
 * - 触摸按压的 compositor 层 / 动画（`privateAttributes/press.stylex.ts`、
 *   `rowPressLayerStyles`）以等价 CSS 近似。
 */

import {getDataTestId} from '../../utils/getDataTestId';
import {
  computed,
  defineAsyncComponent,
  defineComponent,
  h,
  onMounted,
  normalizeStyle,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  watchEffect,
  toValue,
  type Component,
  type CSSProperties,
  type StyleValue,
  type VNodeChild,
} from 'vue';
import {cx, themeProps, type ClassInput} from '../../utils';
import {
  isCoarsePointer,
  useDevWarning,
  usePressFeedback,
} from '../../composables';
import {isElement, isHTMLElement} from '../../composables/nodeType';
import {useFocusAcrossSwap} from '../../composables/useFocusAcrossSwap';
import {useLinkComponent, type LinkComponentType} from '../Link';
import {
  provideItemDescription,
  provideItemLabel,
  provideItemLabelNeeded,
  provideItemListRow,
  provideItemTrailing,
  useItemControlEdge,
  useItemLabelNeeded,
  useItemListRow,
  useItemMarkerColumns,
  useItemTrailing,
} from './ItemContext';
import {
  PRESSABLE_CONTAINER_ATTRIBUTE,
  cancelNestedPress,
  chainEventHandlers,
  proxySurfaceClick,
} from '../../composables/useClickableContainer';
import type {ItemProps} from './Item.types';
import {
  swipeHostOf,
  swipeHostRootClass,
  type SwipeAttachment,
  type SwipeBridge,
  type SwipeEntry,
} from '../Swipe';

/**
 * 官方为 deprecated `swipeActions` 保留的懒加载层：不使用滑动操作的 Item
 * 不打包手势与面板代码（`swipe` 路径由 `createSwipe` 自带层组件）。
 */
const DeprecatedSwipeLayer = defineAsyncComponent(
  () => import('../Swipe').then(module => module.SwipeActionsLayer),
);

defineOptions({name: 'AstryxItem', inheritAttrs: false});

const props = withDefaults(defineProps<ItemProps>(), {
  as: 'div',
  marker: undefined,
  startContent: undefined,
  label: undefined,
  description: undefined,
  endContent: undefined,
  align: 'center',
  density: 'balanced',
  labelLines: undefined,
  descriptionLines: undefined,
  layout: 'stacked',
  onClick: undefined,
  interactiveEl: null,
  href: undefined,
  target: undefined,
  rel: undefined,
  isHighlighted: false,
  isSelected: false,
  isDisabled: false,
  swipe: undefined,
  swipeActions: undefined,
  swipeBehavior: undefined,
  xstyle: undefined,
});

const attrs = useAttrs();
const slots = useSlots();
const pressable = usePressFeedback();
const linkComponent = useLinkComponent();
const rootEl = shallowRef<HTMLElement | null>(null);
const actionLinkRef = shallowRef<HTMLElement | null>(null);

/**
 * 官方 `useFocusAcrossSwap(actionLinkRef)`：禁用导致 RowAnchor（router 组件 ↔
 * 原生 `<a>`）替换时，若焦点掉到页面则还给新元素（spec:AST-085 FR4）。
 */
useFocusAcrossSwap(actionLinkRef, () => props.isDisabled);
const actionButtonRef = shallowRef<HTMLElement | null>(null);

// ---------------------------------------------------------------------------
// Swipe 接线（官方 Item.tsx L723-L773 / L1009-L1030 / L1141-L1153）
// ---------------------------------------------------------------------------
/** 层填充的桥：行根把键盘事件转发给它（Escape 关闭打开的行）。 */
const swipeBridge = shallowRef<SwipeBridge | null>(null);
function setSwipeBridge(bridge: SwipeBridge | null): void {
  swipeBridge.value = bridge;
}
/** 行交给 swipe 运行时的自述（官方 `SwipeRowFacts`）。 */
const swipeFacts = computed(() => ({
  isDelegate: isDelegate.value,
  isDisabled: props.isDisabled,
  isLinkRoot: isLinkRoot.value,
  role: role.value,
}));
/**
 * `swipe` 值的运行时：行交出事实与 key 桥，拿回是否被服务以及服务它的一切
 * （根样式 + 面板/手势层）。
 */
const swipeAttachment = computed<SwipeAttachment | null>(() => {
  if (props.swipe == null) {
    return null;
  }
  return swipeHostOf(props.swipe)?.attach(swipeFacts.value, setSwipeBridge) ?? null;
});
const swipeLayer = computed(() => swipeAttachment.value?.layer ?? null);
// 官方 deprecated 路径是 `lazy` + `<Suspense fallback={null}>`：服务端与首帧
// 都不渲染面板。Vue 的 async component 在 SSR 会解析渲染，因此显式只在挂载后
// 渲染，复刻官方服务端/首帧输出。
const isMounted = shallowRef(false);
onMounted(() => {
  isMounted.value = true;
});

/**
 * 官方 `servesSwipeActions`（deprecated 路径的角色门）：内容和 role 允许交互
 * 后代时才服务。`swipe` 路径由运行时自己判定（`createSwipe`）。
 */
const SWIPE_ROLES = new Set(['listitem']);
const deprecatedSwipe = computed(() =>
  props.swipe == null ? props.swipeActions : undefined,
);
const deprecatedLeading = computed<ReadonlyArray<SwipeEntry>>(
  () => (deprecatedSwipe.value?.leading ?? []) as unknown as SwipeEntry[],
);
const deprecatedTrailing = computed<ReadonlyArray<SwipeEntry>>(
  () => (deprecatedSwipe.value?.trailing ?? []) as unknown as SwipeEntry[],
);
const hasDeprecatedSwipe = computed(() => {
  const actions = deprecatedSwipe.value;
  if (actions == null) {
    return false;
  }
  const hasEntries =
    (actions.leading?.length ?? 0) > 0 || (actions.trailing?.length ?? 0) > 0;
  return (
    hasEntries &&
    !props.isDisabled &&
    !isDelegate.value &&
    !isLinkRoot.value &&
    (role.value == null || SWIPE_ROLES.has(role.value))
  );
});

// 官方 deprecated 路径的开发期警告（L750-L767）。
useDevWarning(
  'Item',
  '`swipeBehavior="commit"` fires no entry on a side with two or more ' +
    'entries. Give a committing side one entry, or use ' +
    '`swipeBehavior="reveal"`.',
  () =>
    hasDeprecatedSwipe.value &&
    props.swipeBehavior === 'commit' &&
    (deprecatedLeading.value.length > 1 || deprecatedTrailing.value.length > 1),
);
useDevWarning(
  'Item',
  '`swipe` is set, so the deprecated `swipeActions` and `swipeBehavior` are ignored.',
  () =>
    props.swipe != null &&
    (props.swipeActions != null || props.swipeBehavior != null),
);

// ---------------------------------------------------------------------------
// 上下文（官方 Item.tsx L661-L662 / L819-L833 / L925）
// ---------------------------------------------------------------------------
const itemListRow = useItemListRow();
const itemMarkerColumns = useItemMarkerColumns();
const itemTrailing = useItemTrailing();
const itemControlEdge = useItemControlEdge();
const itemLabelNeeded = useItemLabelNeeded();

// ---------------------------------------------------------------------------
// 内容判定（官方 utils/isRenderable：null/undefined/boolean/'' 视为空）
// ---------------------------------------------------------------------------
function isRenderable(value: unknown): boolean {
  return value != null && typeof value !== 'boolean' && value !== '';
}
/** Vue templates typically use kebab-case (`#end-content`); tests and some
 *  call sites pass camelCase (`#endContent`). Accept both. */
const SLOT_ALIASES: Record<string, readonly string[]> = {
  startContent: ['startContent', 'start-content'],
  endContent: ['endContent', 'end-content'],
};
function slotFn(name: string) {
  for (const key of SLOT_ALIASES[name] ?? [name]) {
    const slot = slots[key];
    if (slot != null) return slot;
  }
  return undefined;
}
function hasSlot(name: string): boolean {
  return slotFn(name) != null;
}
/** 内容优先取插槽，其次取同名 prop（官方 ReactNode → Vue 插槽的映射）。 */
function content(name: string, propValue: VNodeChild): VNodeChild {
  const slot = slotFn(name);
  return slot != null ? (slot() as VNodeChild) : propValue;
}
function pushContent(target: VNodeChild[], value: VNodeChild): void {
  if (!isRenderable(value)) return;
  if (Array.isArray(value)) {
    for (const item of value) pushContent(target, item as VNodeChild);
    return;
  }
  target.push(value);
}

const hasMarker = computed(
  () => hasSlot('marker') || isRenderable(props.marker),
);
const hasLabel = computed(() => hasSlot('label') || isRenderable(props.label));
const hasDescription = computed(
  () => hasSlot('description') || isRenderable(props.description),
);
const hasStartContent = computed(
  () => hasSlot('startContent') || isRenderable(props.startContent),
);
const hasEndContent = computed(
  () => hasSlot('endContent') || isRenderable(props.endContent),
);

// ---------------------------------------------------------------------------
// id 发布（官方 ItemDescriptionContext / ItemLabelContext / ItemLabelNeededContext）
// ---------------------------------------------------------------------------
const descriptionID = useId();
const labelID = useId();
const publishedLabelID = computed<string | null>(() =>
  itemLabelNeeded && hasLabel.value ? labelID : null,
);

provideItemDescription(
  computed<string | null>(() =>
    hasDescription.value ? descriptionID : null,
  ),
);
provideItemLabel(publishedLabelID);
provideItemLabelNeeded(false);
provideItemListRow(false);
provideItemTrailing(null);

// ---------------------------------------------------------------------------
// 交互模式（官方 Item.tsx L663-L721 / L777-L817 / L891）
// ---------------------------------------------------------------------------
const role = computed<string | undefined>(() => {
  const value = (attrs as Record<string, unknown>).role;
  return typeof value === 'string' ? value : undefined;
});
const delegate = computed(() => toValue(props.interactiveRef) ?? props.interactiveEl);
const isDelegate = computed(() => props.interactiveRef != null || delegate.value != null);
const isInteractive = computed(
  () => props.onClick != null || props.href != null || isDelegate.value,
);
const hasParentRole = computed(() => role.value != null);
const isLinkRoot = computed(
  () => typeof props.as !== 'string' && props.href != null,
);
const hasOwnAction = computed(
  () =>
    (props.onClick != null || props.href != null) &&
    !hasParentRole.value &&
    !isLinkRoot.value,
);
const isLinkRow = computed(
  () =>
    itemListRow &&
    props.onClick == null &&
    props.href != null &&
    !isLinkRoot.value,
);

// 官方 Item 的 dev warning（L691-L697）：委托模式与 onClick/href 互斥。
useDevWarning(
  'Item',
  '`interactiveRef` or `interactiveEl` is mutually exclusive with `onClick`/`href`. In ' +
    'delegation mode the row only forwards clicks to the referenced control, ' +
    'so `onClick`/`href` are ignored. Drop one of them.',
  () => isDelegate.value && (props.onClick != null || props.href != null),
);

/** 官方 ARIA_SELECTED_ROLES（WAI-ARIA 1.2 允许 aria-selected 的 role）。 */
const ARIA_SELECTED_ROLES = new Set([
  'option',
  'tab',
  'row',
  'gridcell',
  'columnheader',
  'rowheader',
  'treeitem',
]);
const allowsAriaSelected = computed(
  () => role.value != null && ARIA_SELECTED_ROLES.has(role.value),
);
const ariaCurrent = computed<string | boolean | undefined>(() => {
  const caller = (attrs as Record<string, unknown>)['aria-current'];
  if (typeof caller === 'string' || caller === false) return caller;
  return props.isSelected && !allowsAriaSelected.value ? true : undefined;
});
const controlCurrent = computed<string | boolean | undefined>(() =>
  ariaCurrent.value === false || ariaCurrent.value === 'false'
    ? undefined
    : ariaCurrent.value,
);
const currentOnFocusTarget = computed(
  () =>
    !hasParentRole.value &&
    !isLinkRoot.value &&
    (isDelegate.value || props.href != null || props.onClick != null),
);

/** 官方 computeTargetAndRel（`src/Link/computeTargetAndRel.ts` 的组件内副本）。 */
const targetAndRel = computed(() => {
  if (props.target !== '_blank') {
    return {target: props.target, rel: props.rel};
  }
  const tokens = props.rel?.split(/\s+/).filter(Boolean) ?? [];
  for (const token of ['noopener', 'noreferrer']) {
    if (!tokens.includes(token)) tokens.push(token);
  }
  return {target: props.target, rel: tokens.join(' ')};
});

/** 官方 `RowAnchor = isDisabled ? 'a' : LinkComponent`。 */
const rowAnchor = computed<LinkComponentType>(() =>
  props.isDisabled ? 'a' : linkComponent.value,
);

// ---------------------------------------------------------------------------
// 元素 ref（官方 actionLinkRef / actionButtonRef / containerRef）
// ---------------------------------------------------------------------------
function resolveElement(node: unknown): HTMLElement | null {
  if (isHTMLElement(node)) return node;
  const element = (node as {$el?: unknown} | null)?.$el;
  return isHTMLElement(element) ? element : null;
}
function setRootEl(node: unknown): void {
  rootEl.value = resolveElement(node);
}
function setActionLink(node: unknown): void {
  actionLinkRef.value = resolveElement(node);
}
function setActionButton(node: unknown): void {
  actionButtonRef.value = resolveElement(node);
}

// ---------------------------------------------------------------------------
// 点击 / 指针委托（官方 Item.tsx L716-L721 / L684-L689 / L893-L921）
// ---------------------------------------------------------------------------
function proxyClick(event: MouseEvent): void {
  // 官方 `useClickableContainerProxy` 的 disabled 早退：禁用行不把表面点击
  // 代理给嵌套控件（保持 SSR 标记与官方一致，但不激活）。
  if (props.isDisabled) return;
  proxySurfaceClick(
    event,
    rootEl.value,
    delegate.value ?? actionLinkRef.value,
  );
}

function handleContainerClick(event: MouseEvent): void {
  if (props.isDisabled) return;
  const target = event.target;
  if (
    isElement(target) &&
    target.closest('button, a, input, select, textarea') != null
  ) {
    return;
  }
  if (isLinkRow.value) {
    const row = event.currentTarget;
    if (!isHTMLElement(row)) return;
    const box = row.getBoundingClientRect();
    const isInBand =
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom;
    if (
      event.detail > 0 &&
      (isInBand || isCoarsePointer(row.ownerDocument.defaultView))
    ) {
      proxySurfaceClick(event, row, actionLinkRef.value);
    }
    return;
  }
  props.onClick?.(event);
}

const primaryOnClick = computed<
  ((event: MouseEvent) => void) | undefined
>(() => {
  if (isDelegate.value) return proxyClick;
  if (hasParentRole.value) return props.onClick;
  if (isInteractive.value) return handleContainerClick;
  return undefined;
});

function pressOnRow(event: PointerEvent): void {
  cancelNestedPress(
    event,
    event.currentTarget as Element | null,
    props.href != null ? actionLinkRef.value : actionButtonRef.value,
  );
}

function delegatedOnPointerDown(event: PointerEvent): void {
  cancelNestedPress(event, rootEl.value, delegate.value);
}

/** 官方 disabledInteractionProps：禁用控件保持键盘可达但无法激活。 */
function handleButtonClick(event: MouseEvent): void {
  if (props.isDisabled) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  props.onClick?.(event);
}
function handleButtonKeydown(event: KeyboardEvent): void {
  if (!props.isDisabled) return;
  if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
}

// ---------------------------------------------------------------------------
// 根元素事件
// ---------------------------------------------------------------------------
function normalizeListener(
  value: unknown,
): ((event: never) => void) | undefined {
  if (typeof value === 'function') return value as (event: never) => void;
  if (Array.isArray(value)) {
    const handlers = value.filter(
      (item): item is (event: never) => void => typeof item === 'function',
    );
    if (handlers.length > 0) return chainEventHandlers(...handlers);
  }
  return undefined;
}
function readListener(
  ...keys: string[]
): ((event: never) => void) | undefined {
  for (const key of keys) {
    const handler = normalizeListener(
      (attrs as Record<string, unknown>)[key],
    );
    if (handler != null) return handler;
  }
  return undefined;
}

const rootPointerDown = computed<
  ((event: PointerEvent) => void) | undefined
>(() => {
  const caller = readListener(
    'onPointerdown',
    'onPointerDown',
    'onpointerdown',
  ) as ((event: PointerEvent) => void) | undefined;
  if (isDelegate.value) {
    return chainEventHandlers(caller, delegatedOnPointerDown);
  }
  if (hasOwnAction.value && !props.isDisabled) {
    return chainEventHandlers(caller, pressOnRow);
  }
  return caller;
});

// ---------------------------------------------------------------------------
// 委托模式：把 aria-current 同步到调用方的嵌套控件（官方 L799-L817）
// ---------------------------------------------------------------------------
watchEffect(
  onCleanup => {
    const control = delegate.value;
    if (
      !isDelegate.value ||
      !currentOnFocusTarget.value ||
      control == null ||
      controlCurrent.value === undefined ||
      control.hasAttribute('aria-current')
    ) {
      return;
    }
    const written = String(controlCurrent.value);
    control.setAttribute('aria-current', written);
    onCleanup(() => {
      if (control.getAttribute('aria-current') === written) {
        control.removeAttribute('aria-current');
      }
    });
  },
  {flush: 'post'},
);

// ---------------------------------------------------------------------------
// 根元素属性（官方 L1032-L1111）
// ---------------------------------------------------------------------------
const themedData = computed(() =>
  themeProps('item', {
    density: props.density,
    align: props.align,
    highlighted: props.isHighlighted ? 'highlighted' : null,
    selected: props.isSelected ? 'selected' : null,
    disabled: props.isDisabled ? 'disabled' : null,
  }),
);

/** 由本组件消费、不再透传到根元素的 attrs。 */
const RESERVED_ATTRS = new Set([
  'class',
  'style',
  'aria-current',
  'aria-selected',
  'aria-disabled',
  'onPointerdown',
  'onPointerDown',
  'onpointerdown',
]);

const rootClass = computed(() =>
  cx(
    themedData.value.class,
    isInteractive.value && 'astryx-item--interactive',
    isDelegate.value && 'astryx-item--delegate',
    props.isHighlighted && 'astryx-item--highlighted',
    props.isSelected && 'astryx-item--selected',
    props.isDisabled && !hasParentRole.value && 'astryx-item--disabled',
    isLinkRoot.value && 'astryx-item--link-root',
    props.align === 'start' && 'astryx-item--align-start',
    props.align === 'first-line' && 'astryx-item--align-first-line',
    // 官方 `swipeAttachment?.rootStyle` / `hasDeprecatedSwipe && swipeHostStyles.root`：
    // 行根带上 swipe 的触摸动作与平移（类声明在 Swipe/swipe.css）。
    (swipeAttachment.value != null || hasDeprecatedSwipe.value) &&
      swipeHostRootClass,
    props.className,
    attrs.class as ClassInput,
  ),
);

const rootStyle = computed(() => normalizeStyle([props.xstyle, attrs.style as StyleValue]));

const rootBindings = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {};
  const hasSwipe = swipeAttachment.value != null || hasDeprecatedSwipe.value;
  for (const [key, value] of Object.entries(attrs as Record<string, unknown>)) {
    if (RESERVED_ATTRS.has(key)) continue;
    // 官方 swipeHandlers 在 restProps 之后展开：行被 swipe 服务时覆盖调用方的
    // onKeyDown（本行只把键盘事件转发进桥）。其它情况调用方的处理器保留。
    if (hasSwipe && /^onkeydown$/i.test(key)) continue;
    out[key] = value;
  }
  if (hasSwipe) {
    out.onKeydown = (event: KeyboardEvent) =>
      swipeBridge.value?.onKeyDown(event);
  }
  out['aria-selected'] =
    allowsAriaSelected.value && props.isSelected ? 'true' : undefined;
  // 交互行把标记移到获得焦点的元素上（调用方的 aria-current 也一样）。
  out['aria-current'] = currentOnFocusTarget.value
    ? undefined
    : ariaCurrent.value;
  out['aria-disabled'] = props.isDisabled || undefined;
  if (isInteractive.value) Object.assign(out, pressable);
  if (isDelegate.value) out[PRESSABLE_CONTAINER_ATTRIBUTE] = 'true';
  // 官方 linkRootProps：根元素本身就是链接组件时，地址落在根上。
  if (isLinkRoot.value) {
    out.href = props.isDisabled ? undefined : props.href;
    out.target = props.isDisabled ? undefined : targetAndRel.value.target;
    out.rel = props.isDisabled ? undefined : targetAndRel.value.rel;
  }
  const click = primaryOnClick.value;
  if (click != null) out.onClick = click;
  const pointerdown = rootPointerDown.value;
  if (pointerdown != null) out.onPointerdown = pointerdown;
  for (const [key, value] of Object.entries(themedData.value)) {
    if (key !== 'class' && value !== undefined) out[key] = value;
  }
  out.class = rootClass.value;
  const style = rootStyle.value;
  if (style != null && Object.keys(style).length > 0) out.style = style;
  return out;
});

/** 根元素渲染成什么（官方 `as` 多态：HTML 元素名或组件）。 */
const rootTag = computed<string | Component>(() => props.as ?? 'div');

// ---------------------------------------------------------------------------
// 内容渲染（官方 L860-L1007）
// ---------------------------------------------------------------------------
const isInline = computed(
  () => props.layout === 'inline' && hasDescription.value,
);

function renderLabelAndDescription(): VNodeChild[] {
  const nodes: VNodeChild[] = [];
  const isStringLabel =
    !hasSlot('label') && typeof props.label === 'string';
  const labelTruncateClass =
    props.labelLines != null
      ? props.labelLines === 1
        ? 'astryx-item__label--truncate'
        : 'astryx-item__label--clamp'
      : isStringLabel
        ? 'astryx-item__label--truncate'
        : null;
  const labelStyle =
    props.labelLines != null && props.labelLines > 1
      ? ({
          '--astryx-item-label-lines': String(props.labelLines),
        } as CSSProperties)
      : undefined;
  const labelProps: Record<string, unknown> = {
    class: cx(
      'astryx-item__label',
      isInline.value && 'astryx-item__label--inline',
      labelTruncateClass,
    ),
  };
  if (publishedLabelID.value != null) labelProps.id = publishedLabelID.value;
  if (labelStyle != null) labelProps.style = labelStyle;
  nodes.push(
    h('span', labelProps, content('label', props.label) as never),
  );

  if (hasDescription.value) {
    const isStringDescription =
      !hasSlot('description') && typeof props.description === 'string';
    const descriptionTruncateClass =
      props.descriptionLines != null
        ? props.descriptionLines === 1
          ? 'astryx-item__description--truncate'
          : 'astryx-item__description--clamp'
        : isStringDescription || isInline.value
          ? 'astryx-item__description--truncate'
          : null;
    const descriptionStyle =
      props.descriptionLines != null && props.descriptionLines > 1
        ? ({
            '--astryx-item-description-lines': String(
              props.descriptionLines,
            ),
          } as CSSProperties)
        : undefined;
    const descriptionProps: Record<string, unknown> = {
      id: descriptionID,
      class: cx(
        'astryx-item__description',
        isInline.value && 'astryx-item__description--inline',
        descriptionTruncateClass,
      ),
    };
    if (descriptionStyle != null) descriptionProps.style = descriptionStyle;
    nodes.push(
      h(
        'span',
        descriptionProps,
        content('description', props.description) as never,
      ),
    );
  }
  return nodes;
}

function renderContent(): VNodeChild[] {
  const labelAndDescription = renderLabelAndDescription();
  const inlineClass = isInline.value
    ? ['astryx-item__content--inline']
    : [];
  const disabledClass = props.isDisabled
    ? ['astryx-item__content--disabled']
    : [];

  // 委托模式与父级 role 模式：标签放在普通 span 里；键盘访问在嵌套控件上，
  // 不渲染不可见 button/anchor，行不增加第二个 tab 停点。
  if (hasParentRole.value || isDelegate.value) {
    return [
      h(
        'span',
        {
          class: cx(
            'astryx-item__content',
            ...inlineClass,
            ...disabledClass,
          ),
        },
        labelAndDescription,
      ),
    ];
  }

  // 链接行：不可见 anchor（禁用时是 role=link、无目的地的 anchor）。
  if (props.href != null && !isLinkRoot.value) {
    const anchorProps: Record<string, unknown> = props.isDisabled
      ? {role: 'link', 'aria-disabled': 'true', tabindex: '0'}
      : {
          href: props.href,
          target: targetAndRel.value.target,
          rel: targetAndRel.value.rel,
        };
    anchorProps['aria-current'] = ariaCurrent.value;
    anchorProps['data-astryx-focus-owner'] = '';
    anchorProps.ref = setActionLink;
    anchorProps.class = cx(
      'astryx-item__control',
      'astryx-item__control--anchor',
      isInline.value && 'astryx-item__control--inline',
      props.isDisabled && 'astryx-item__control--disabled',
    );
    // 组件根（自定义 link 组件）需要函数插槽；原生 anchor 用子节点数组。
    const anchorChildren =
      typeof rowAnchor.value === 'string'
        ? (labelAndDescription as never)
        : ({default: () => labelAndDescription} as never);
    return [h(rowAnchor.value, anchorProps, anchorChildren)];
  }

  // 点击行：不可见 button（禁用时 aria-disabled + 点击/键盘拦截）。
  if (props.onClick != null) {
    return [
      h(
        'button',
        {
          type: 'button',
          ref: setActionButton,
          class: cx(
            'astryx-item__control',
            'astryx-item__control--button',
            isInline.value && 'astryx-item__control--inline',
            props.isDisabled && 'astryx-item__control--disabled',
          ),
          'aria-current': ariaCurrent.value,
          'aria-disabled': props.isDisabled || undefined,
          'data-astryx-focus-owner': '',
          onClick: handleButtonClick,
          onKeydown: handleButtonKeydown,
        },
        labelAndDescription as never,
      ),
    ];
  }

  return [
    h(
      'span',
      {
        class: cx(
          'astryx-item__content',
          ...inlineClass,
          ...disabledClass,
        ),
      },
      labelAndDescription,
    ),
  ];
}

function renderInner(): VNodeChild[] {
  const out: VNodeChild[] = [];
  const markerNode = content('marker', props.marker);
  const markerRendered = hasMarker.value;
  if (markerRendered) pushContent(out, markerNode);

  const nodes: VNodeChild[] = [];
  if (itemControlEdge.value === 'start' && isRenderable(itemTrailing.value)) {
    pushContent(nodes, itemTrailing.value);
  }
  if (hasStartContent.value) {
    nodes.push(
      h(
        'span',
        {
          class: cx(
            'astryx-item__start',
            props.align === 'first-line' && 'astryx-item__slot--first-line',
          ),
        },
        content('startContent', props.startContent) as never,
      ),
    );
  }
  pushContent(nodes, renderContent());
  if (hasEndContent.value) {
    nodes.push(
      h(
        'span',
        {
          class: cx(
            'astryx-item__end',
            props.align === 'first-line' && 'astryx-item__slot--first-line',
            props.isDisabled && 'astryx-item__content--disabled',
          ),
        },
        content('endContent', props.endContent) as never,
      ),
    );
  }
  if (itemControlEdge.value === 'end' && isRenderable(itemTrailing.value)) {
    pushContent(nodes, itemTrailing.value);
  }

  if (
    markerRendered &&
    itemMarkerColumns.value != null &&
    props.marker === itemMarkerColumns.value
  ) {
    out.push(
      h(
        'span',
        {
          class: cx(
            'astryx-item__marker-content',
            props.align === 'first-line' &&
              'astryx-item__marker-content--first-line',
          ),
          'data-astryx-focus-owner': 'group',
        },
        nodes,
      ),
    );
  } else {
    pushContent(out, nodes);
  }
  return out;
}

const ItemInner = defineComponent({
  name: 'AstryxItemInner',
  setup() {
    return () => renderInner();
  },
});

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ---- styles.root ---- */
  .astryx-item {
    --_item-marker-room: 0px;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    /* 官方把 inline inset 发布为 --_item-inset-inline，padding 由它派生，
       List 的 edge 处理据此补偿（主题可覆写该私有变量）。 */
    --_item-inset-inline: var(--spacing-2);
    padding-inline: var(--_item-inset-inline);
    position: relative;
    box-sizing: border-box;
    text-align: start;
    border-radius: var(--radius-element);
    /* 官方 focusWithinOwner 的 rest 值；命中标记控件时下面覆盖。 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  /* ---- densityStyles ---- */
  .astryx-item[data-density='compact'] {
    padding-block: var(--spacing-1);
  }

  .astryx-item[data-density='balanced'] {
    padding-block: var(--spacing-2);
  }

  .astryx-item[data-density='spacious'] {
    padding-block: var(--spacing-3);
    --_item-inset-inline: var(--spacing-3);
  }

  /* ---- styles.alignStart / alignFirstLine ---- */
  .astryx-item--align-start {
    align-items: flex-start;
  }

  .astryx-item--align-first-line {
    align-items: baseline;
  }

  /* ---- styles.interactive（含 interactionOverlayStyles 的等价 hover/press） ---- */
  /* background-color 静止值对应官方 interactionOverlayStyles.backgroundColor
     的 default（xjbqb8w）。不加 :not 守卫：填充规则在后面，同 specificity 由
     源序决定覆写——正是官方 stylex.props 里 overlay 在前、fill 在后的合成序。
     （若改用 :not 守卫提高 specificity，普查提取的层叠判赢会反过来吞掉
     选中填充的 --color-accent-muted 令牌。） */
  .astryx-item--interactive {
    cursor: pointer;
    background-color: transparent;
    transition-property: background-color;
    transition-duration: var(--duration-fast-min);
    transition-timing-function: var(--ease-standard);
    --_press-paint: color-mix(
      in srgb,
      var(--color-overlay-pressed) calc(var(--astryx-press-alpha) * 100%),
      transparent
    );
    --_press-paint-image: linear-gradient(
      var(--_press-paint),
      var(--_press-paint)
    );
  }

  .astryx-item--interactive:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* ---- styles.highlighted / selected ---- */
  .astryx-item--highlighted {
    background-color: var(--color-overlay-hover);
  }

  .astryx-item--selected {
    background-color: var(--color-accent-muted);
  }

  /* 无状态填充的行：hover/active 走 background-color（官方
     interactionOverlayStyles.backgroundColor，编译类 xjbqb8w/xoevpu5/x1anq1lc/
     xprvw0a/x1s5nr2v/x13ugjdw/xl8sb5e）。静态填充行的填充规则在上面，
     同层同优先级靠后，覆盖这里的 transparent 静止值。 */

  @media (hover: hover) {
    .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):hover {
      background-color: var(--color-overlay-hover);
    }
    /* 选中行：填充保留，hover 作为 image 层叠加（官方 cellOnImage 的
       hover 臂；highlighted 行按 cellOnImagePressOnly 不画 hover——其填充
       已是 hover 色调，再画会与按压无异）。 */
    .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])).astryx-item--selected:hover {
      background-image: linear-gradient(
        var(--color-overlay-hover),
        var(--color-overlay-hover)
      );
    }
  }

  /* 官方 ENABLED 守卫只有 :disabled/[aria-disabled]；data-astryx-press-held
     （swipe 行保持）从不出现在官方 CSS 里——控制器不为被保持的行写按压属性，
     粗指针下 :active 本来就是 transparent。 */
  .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):active {
    background-color: var(--color-overlay-pressed);
  }

  .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):is(.astryx-item--highlighted, .astryx-item--selected):active {
    background-image: linear-gradient(
      var(--color-overlay-pressed),
      var(--color-overlay-pressed)
    );
  }

  /* coarse pointer：:active 无条件让位（官方 x1s5nr2v/x3f84ok 不带按压属性
     排除）——按压期间真正作画的是 ::before 合成层，颜色臂若不在此时透明，
     按压色会与合成层双份叠加。 */
  @media (pointer: coarse) {
    .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):active {
      background-color: transparent;
    }
    .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):is(.astryx-item--highlighted, .astryx-item--selected):active {
      background-image: none;
    }
  }

  /* 控制器作画期间颜色臂让位给 image（官方 x13ugjdw/xl8sb5e：hybrid 设备上
     仿真 :hover 与 :active 也可能命中，否则按压会画两份）。此规则必须排在
     hover/active 颜色臂之后： specificity 相同时由源序决定胜负。 */
  .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):is([data-astryx-press='on'], [data-astryx-press='fading']) {
    background-color: transparent;
  }

  /* 触摸按压：控制器在根上写 data-astryx-press，强度变量由 tokens.css 的
     @property --astryx-press-alpha 驱动；按压以 image 层叠加（选中行保留填充）。
     官方臂在 ENABLED 守卫内（x7ngsy6/xubczrd）。 */
  .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):is([data-astryx-press='on'], [data-astryx-press='fading']) {
    background-image: var(--_press-paint-image);
  }

  .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):is(.astryx-item--highlighted, .astryx-item--selected):is([data-astryx-press='on'], [data-astryx-press='fading']) {
    background-image: var(--_press-paint-image);
  }

  /* 粗指针下 image 臂让位给 ::before 合成层（官方 cell 的覆盖：按压 image 在
     coarse 下为 none）。必须与上面的 image 臂同守卫、同 specificity 并排在
     其后，否则细指针臂会压过它，按压色与合成层双份叠加。 */
  @media (pointer: coarse) {
    .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):not(.astryx-item--highlighted):not(.astryx-item--selected):is([data-astryx-press='on'], [data-astryx-press='fading']) {
      background-image: none;
    }
    .astryx-item--interactive:where(:not(:disabled, [aria-disabled='true'])):is(.astryx-item--highlighted, .astryx-item--selected):is([data-astryx-press='on'], [data-astryx-press='fading']) {
      background-image: none;
    }
  }

  /* ---- styles.disabled / linkRoot / disabledContent ---- */
  .astryx-item--disabled {
    cursor: default;
    pointer-events: none;
  }

  .astryx-item--link-root {
    color: inherit;
    text-decoration: none;
  }

  .astryx-item__content--disabled,
  .astryx-item__control--disabled {
    opacity: 0.5;
  }

  /* ---- 焦点环（官方 focusWithinOwner / focusOutlineStyles.focusWithin） ---- */
  /* 官方 Item.tsx L1076 按行选择环 flavor：`isDelegate ? focusWithin :
     focusWithinOwner` —— 委托行根本不携带 owner 环的原子类（StyleX 合并逐行
     定案），而不是两条规则同时存在由浏览器竞赛。菜单行（MenuRow 家族，官方
     DropdownMenuItem.tsx L312 等在 xstyle 里放 focusOutlineStyles.focusVisible）
     在合并中整条替换 owner 环，同样不携带这些原子类。两处 `:not()` 类否定复刻
     同一 per-instance 定案；运行时为中性变化（委托行与菜单行的内容都是无
     owner 标记控件的纯 span —— hasParentRole / isDelegate 分支，owner `:has`
     本来就不可能命中）。 */
  .astryx-item:not(.astryx-item--delegate):not(.astryx-dropdown-menu-item):has(> [data-astryx-focus-owner]:focus-visible, > [data-astryx-focus-owner="group"] > [data-astryx-focus-owner]:focus-visible) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* 委托模式：焦点在嵌套控件上（控件不必带 owner 标记）。 */
  .astryx-item--delegate:has(:focus-visible) {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- 布局：marker/content 两格（官方 markerContent / markerContentFirstLine） ---- */
  .astryx-item__marker-content {
    padding-inline-start: var(--_item-marker-room);
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: inherit;
    align-self: stretch;
    gap: inherit;
  }

  .astryx-item--align-first-line .astryx-item__marker-content,
  .astryx-item__marker-content--first-line {
    align-self: baseline;
  }

  /* ---- start / end 槽（官方 startContent / endContent / firstLineSlot） ---- */
  .astryx-item__start {
    flex: 0 0 auto;
    display: flex;
  }

  .astryx-item__end {
    flex: 0 0 auto;
    display: flex;
    margin-inline-start: auto;
  }

  .astryx-item__slot--first-line {
    align-items: center;
  }

  /* 官方 firstLineSlot::before：与标签同字号行高的零宽一行文本，使槽中心
     落在标签首行上（纯 CSS，无测量）。 */
  .astryx-item__slot--first-line::before {
    content: '\200B';
    content: '\200B' / '';
    width: 0;
    overflow: hidden;
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  /* ---- 中央区域（官方 content / inlineContent / invisibleButton / invisibleAnchor） ---- */
  .astryx-item__content,
  .astryx-item__control {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    text-align: start;
  }

  .astryx-item__content--inline,
  .astryx-item__control--inline {
    flex-direction: row;
    align-items: center;
    column-gap: var(--spacing-1);
  }

  .astryx-item__control {
    cursor: inherit;
    color: inherit;
    outline: none;
  }

  .astryx-item__control:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-item__control--anchor {
    text-decoration: none;
  }

  /* ---- 标签 / 描述（官方 label / description 及其截断变体） ---- */
  .astryx-item__label {
    color: var(--_item-label-color, var(--color-text-primary));
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  .astryx-item__label--inline {
    flex-shrink: 0;
  }

  .astryx-item__label--truncate {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .astryx-item__label--clamp {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--astryx-item-label-lines);
  }

  .astryx-item__description {
    color: var(--_item-description-color, var(--color-text-secondary));
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
  }

  .astryx-item__description--inline {
    flex-shrink: 1;
    min-width: 0;
  }

  .astryx-item__description--truncate {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .astryx-item__description--clamp {
    overflow: hidden;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--astryx-item-description-lines);
  }
}
</style>
