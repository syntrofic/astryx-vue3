<template>
  <span
    v-if="mode() === 'text'"
    ref="textEl"
    tabindex="0"
    :aria-describedby="describedBy || undefined"
    class="astryx-tooltip__trigger astryx-tooltip__trigger--inline"
    :class="{'astryx-tooltip__trigger--hover-indication': showHoverIndication}">
    <slot />
  </span>
  <div v-else-if="mode() === 'element'" ref="wrapperEl" class="astryx-tooltip__wrapper">
    <slot />
  </div>
  <TooltipLayer />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.23 src/Tooltip/Tooltip.tsx + useTooltip.tsx

/**
 * @file Tooltip.vue
 * @input 触发器（默认插槽）/ content / placement / alignment / delay / hideDelay /
 *   focusTrigger / touchTrigger / isEnabled / isOpen / isDefaultOpen /
 *   hasHoverIndication / anchor（外部锚点，sibling 模式）
 * @output 官方 Tooltip 的 Vue 版：hover/focus 延迟、role="tooltip"、
 *   aria-describedby、反色表面、Layer 定位与关闭
 * @position Core 组件；InfoTip 复用（sibling 模式 + 命令式 show/hide）。
 *
 * DOM（对齐官方）：
 * - 纯文本触发器：`<span tabindex=0 aria-describedby=id>text</span>` + layer
 * - 元素触发器：`<div style="display:contents">children</div>` + layer，
 *   id 由 layout effect 写到第一个子元素（Vue 用 watch flush:post 等价）
 * - sibling 模式：只渲染 layer，aria-describedby 写到外部锚点
 * - layer：`<div id role="tooltip" popover="manual" class="astryx-tooltip …">`
 *
 * 延迟：官方用 JS 计时器（delay/hideDelay），无 CSS 变量；Vue 同语义，
 * hideDelay=0 时的 100ms hover 桥接保留（WCAG 1.4.13）。
 *
 */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  isRef,
  shallowRef,
  useSlots,
  watch,
  type VNode,
} from 'vue';
import {Comment, Fragment, Text} from 'vue';
import {resolveAnchor} from '../Layer';
import type {TooltipProps} from './Tooltip.types';
import {ensureTooltipFocusStyles} from './tooltipFocusStyles';
import {visibleText} from '../../composables/useCutTextOnKeyboardFocus';
import {useTooltipInternal} from './useTooltip';

defineOptions({name: 'AstryxTooltip', inheritAttrs: false});

const props = withDefaults(defineProps<TooltipProps>(), {
  // Boolean prop 缺省会被 Vue 转成 false；显式 undefined 保留受控语义。
  isOpen: undefined,
  isDefaultOpen: false,
  isEnabled: true,
  delay: 200,
  hideDelay: 0,
  placement: 'above',
  alignment: 'center',
  focusTrigger: 'auto',
  touchTrigger: 'auto',
  hasHoverIndication: 'auto',
});

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
  (e: 'update:open', isOpen: boolean): void;
  (e: 'show'): void;
  (e: 'hide'): void;
}>();

const slots = useSlots();
const wrapperEl = shallowRef<HTMLDivElement | null>(null);
const textEl = shallowRef<HTMLElement | null>(null);
const triggerEl = shallowRef<HTMLElement | null>(null);

function reportOpen(open: boolean): void {
  emit('openChange', open);
  if (props.isOpen === undefined) emit('update:open', open);
  if (open) emit('show');
  else emit('hide');
}

const tooltip = useTooltipInternal({
  get placement() { return props.placement; },
  get alignment() { return props.alignment; },
  get delay() { return props.delay; },
  get hideDelay() { return props.hideDelay; },
  get focusTrigger() { return props.focusTrigger; },
  get touchTrigger() { return props.touchTrigger; },
  get isEnabled() { return props.isEnabled; },
  isDefaultOpen: props.isDefaultOpen,
  open: () => props.isOpen,
  id: () => props.id,
  onShow: () => reportOpen(true),
  onHide: () => reportOpen(false),
});
const describedBy = tooltip.describedByRef;
const TooltipLayer = () => tooltip.renderTooltip(slots.content?.() ?? props.content);

// ---- 子节点判定：纯文本 / 元素 / sibling -----------------------------------
function isTextVNode(node: VNode | null | undefined): boolean {
  if (node == null) return true;
  if (node.type === Text) return true;
  if (node.type === Comment) return true;
  return false;
}

function isTextChildren(nodes: VNode[]): boolean {
  let hasText = false;
  for (const node of nodes) {
    if (node == null) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      const inner = isTextChildren(node.children as VNode[]);
      if (!inner && (node.children as VNode[]).length > 0) return false;
      hasText = hasText || inner;
      continue;
    }
    if (node.type === Comment) continue;
    if (!isTextVNode(node)) return false;
    if (node.type === Text) hasText = true;
  }
  return hasText;
}

function mode(): 'sibling' | 'text' | 'element' {
  if (!slots.default) return 'sibling';
  return isTextChildren(slots.default()) ? 'text' : 'element';
}
const showHoverIndication = computed(() => props.hasHoverIndication !== false);

function readExternalAnchor() {
  const anchor = props.anchorRef;
  return resolveAnchor(props.anchor) ?? resolveAnchor(isRef(anchor) ? anchor.value : anchor?.current);
}

let describedTrigger: HTMLElement | null = null;
let describedId: string | undefined;
let restoreDescription: (() => void) | undefined;
function wireDescription(element: HTMLElement): () => void {
  const id = describedBy.value;
  const previous = element.getAttribute('aria-describedby');
  const ids = (previous ?? '').split(/\s+/).filter(Boolean);
  const merged = [...new Set([...ids, id])].join(' ');
  if (previous === merged) return () => {};
  element.setAttribute('aria-describedby', merged);
  return () => {
    const current = element.getAttribute('aria-describedby');
    if (current === merged && previous) {
      element.setAttribute('aria-describedby', previous);
      return;
    }
    if (ids.includes(id)) return;
    const remaining = (current ?? '').split(/\s+/)
      .filter(value => value !== '' && value !== id);
    if (remaining.length > 0) element.setAttribute('aria-describedby', remaining.join(' '));
    else element.removeAttribute('aria-describedby');
  };
}

function syncTrigger(): void {
  const trigger = readExternalAnchor() ?? textEl.value ?? resolveAnchor(wrapperEl.value?.firstElementChild);
  if (trigger !== triggerEl.value) triggerEl.value = trigger;
  tooltip.interactionRef(trigger);
  tooltip.positionRef(trigger);
  const content = props.content;
  const text = !slots.content && (typeof content === 'string' || typeof content === 'number')
    ? String(content).trim() : '';
  const repeated = trigger && text !== '' && !trigger.hasAttribute('aria-labelledby')
    && text === (trigger.getAttribute('aria-label')?.trim() || visibleText(trigger));
  const described = trigger !== textEl.value && describedBy.value && !repeated ? trigger : null;
  const id = describedBy.value;
  if (described !== describedTrigger || id !== describedId) {
    restoreDescription?.();
    describedTrigger = described;
    describedId = id;
    restoreDescription = described ? wireDescription(described) : undefined;
  } else if (described && !(described.getAttribute('aria-describedby') ?? '').split(/\s+/).includes(id)) {
    restoreDescription = wireDescription(described);
  }
}

let triggerObserver: MutationObserver | undefined;
watch([wrapperEl, textEl, readExternalAnchor, describedBy], () => {
  triggerObserver?.disconnect();
  syncTrigger();
  const wrapper = wrapperEl.value;
  const Observer = wrapper?.ownerDocument.defaultView?.MutationObserver;
  if (wrapper && Observer) {
    triggerObserver = new Observer(syncTrigger);
    triggerObserver.observe(wrapper, {childList: true});
  }
}, {flush: 'post'});

onMounted(() => {
  const doc = triggerEl.value?.ownerDocument ?? document;
  ensureTooltipFocusStyles(doc);
  syncTrigger();
});
onUpdated(syncTrigger);
onBeforeUnmount(() => {
  triggerObserver?.disconnect();
  restoreDescription?.();
});

defineExpose({
  isOpen: tooltip.isOpenRef,
  show: tooltip.show,
  hide: tooltip.hide,
  toggle: tooltip.toggle,
  describedBy,
  id: describedBy,
  el: computed(tooltip.surfaceElement),
});
</script>

<style>
@layer astryx-base {
  /* ---- wrapperContents / wrapperInline（官方 Tooltip.stylex.ts） ---------- */
  .astryx-tooltip__wrapper {
    display: contents;
  }
  .astryx-tooltip__trigger--inline {
    display: inline;
  }

  /* ---- hoverIndication：文本触发器的虚线指示 ----------------------------- */
  .astryx-tooltip__trigger--hover-indication {
    text-decoration-line: underline;
    text-decoration-style: dashed;
    text-decoration-color: var(--color-border-emphasized);
    text-underline-offset: 2px;
  }

  /* ---- container：反色表面（与 Toast 同一套反色，主题一致） -------------- */
  .astryx-tooltip {
    background-color: var(--color-background-inverted);
    color: var(--color-background-surface);
    border-radius: var(--radius-container);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  /* ---- content：内边距与换行 -------------------------------------------- */
  .astryx-tooltip__content {
    padding-top: var(--spacing-1);
    padding-bottom: var(--spacing-1);
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    max-width: 300px;
    word-break: break-word;
  }
}
</style>
