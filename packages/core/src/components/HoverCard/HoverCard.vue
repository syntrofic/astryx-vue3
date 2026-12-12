<template>
  <!-- 纯文本触发器：inline span，Astryx 增加的 tab 停靠点 -->
  <template v-if="isTextTrigger()">
    <span
      ref="textEl"
      tabindex="0"
      :aria-controls="textAriaControls"
      :aria-describedby="label ? undefined : hoverCard.id"
      class="astryx-hover-card__trigger"
      :class="[
        'astryx-hover-card__trigger--inline',
        hasHoverIndication !== false && 'astryx-hover-card__trigger--hover-indication',
      ]">
      <slot />
    </span>
    <RenderCard />
  </template>

  <!-- 元素触发器：display:contents 包裹，ref 落在第一个子元素上 -->
  <template v-else>
    <span ref="wrapperEl" class="astryx-hover-card__wrapper">
      <slot />
    </span>
    <RenderCard />
  </template>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/HoverCard/HoverCard.tsx（423 行）+
// useHoverCard.tsx（769 行，核心子集）

/**
 * @file HoverCard.vue
 * @input 触发器（默认插槽）/ content / placement / alignment / delay / hideDelay /
 *   label / isOpen / isDefaultOpen / hasHoverIndication
 * @output hover/focus 触发的可交互浮层：role=dialog（具名）或 group，
 *   可选 aria-haspopup/aria-controls/aria-expanded 与 aria-describedby
 * @position Core 组件；行为状态机在 useHoverCard（同目录 composable），
 *   本组件只负责触发器形态与 ARIA 连线。
 *
 * 与 Tooltip 的差异（官方语义，已保留）：
 * - 延迟更长（默认 hover 300ms / hide 200ms）；
 * - 指针进入卡片表面时保持打开（WCAG 1.4.13）；
 * - 具名时弹层是 role="dialog" + aria-label，触发器按角色能力补 popup 属性；
 *   未具名时弹层是 role="group"，触发器用 aria-describedby 描述。
 *
 * 已登记差异（docs/parity/HoverCard.md）：
 * - 触摸 tap 判定为简化实现；
 */

import {computed, onBeforeUnmount, shallowRef, useAttrs, useSlots, watch, type VNode} from 'vue';
import {Comment, Fragment, Text} from 'vue';
import {isHTMLElement} from '../../composables';
import type {HoverCardProps} from './HoverCard.types';
import {useHoverCard} from './useHoverCard';

defineOptions({name: 'AstryxHoverCard', inheritAttrs: false});

const props = withDefaults(defineProps<HoverCardProps>(), {
  isOpen: undefined,
  isDefaultOpen: false,
  isEnabled: true,
  delay: 300,
  hideDelay: 200,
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
// 官方 Pick<BaseProps,'xstyle'|'className'|'style'> 之外的调用方 attrs
// （class/style/id/data-*/aria-*/事件）落到同一落点：卡片层容器（Layer 根）。
const attrs = useAttrs();

const hoverCard = useHoverCard({
  placement: () => props.placement,
  alignment: () => props.alignment,
  delay: () => props.delay,
  hideDelay: () => props.hideDelay,
  focusTrigger: () => props.focusTrigger,
  touchTrigger: () => props.touchTrigger,
  isEnabled: () => props.isEnabled,
  label: () => props.label,
  isOpen: () => props.isOpen,
  isDefaultOpen: () => props.isDefaultOpen,
  onShow: () => {
    emit('openChange', true);
    if (props.isOpen === undefined) emit('update:open', true);
    emit('show');
  },
  onHide: () => {
    emit('openChange', false);
    if (props.isOpen === undefined) emit('update:open', false);
    emit('hide');
  },
});

const id = hoverCard.id;
const open = hoverCard.isOpen;

/** 卡片表面：内容 = content 插槽或 content prop。 */
// `XStyle` 允许 null、`LayerXStyle` 不允许；null 与 undefined 运行时都不产
// 生样式，边界处归一为 undefined。
const RenderCard = () => hoverCard.renderHoverCard(
  () => slots.content?.() ?? props.content,
  {
    className: props.className,
    xstyle: props.xstyle ?? undefined,
    style: props.style,
    attrs: {...attrs, waitsForAnchor: slots.default != null},
  },
);

// ---- 纯文本 / 元素模式 -----------------------------------------------------
function textContentKind(nodes: VNode[]): 'text' | 'element' | 'empty' {
  let hasText = false;
  for (const node of nodes) {
    if (node.type === Comment || (node.type === Text && node.children === '')) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      const inner = textContentKind(node.children as VNode[]);
      if (inner === 'element') return 'element';
      hasText ||= inner === 'text';
    } else if (node.type === Text) {
      hasText = true;
    } else {
      return 'element';
    }
  }
  return hasText ? 'text' : 'empty';
}

function isTextTrigger(): boolean {
  return textContentKind(slots.default?.() ?? []) === 'text';
}

/**
 * 文本触发器是 role-less span：官方 ROLELESS_TRIGGER 不支持 aria-haspopup /
 * aria-expanded，只在该卡片打开时用 aria-controls 指向它。
 */
const textAriaControls = computed<string | undefined>(() =>
  props.label && open.value ? id : undefined,
);

// ---- 触发器接线 ------------------------------------------------------------
function popupSupport(el: HTMLElement): {haspopup: boolean; expanded: boolean} {
  const role = el.getAttribute('role')?.trim().split(/\s+/)[0];
  if (role) {
    const haspopup = new Set([
      'application','button','combobox','gridcell','link','menuitem',
      'menuitemcheckbox','menuitemradio','searchbox','slider','tab','textbox','treeitem',
    ]).has(role);
    const expanded = new Set([
      'application','button','checkbox','columnheader','combobox','gridcell','link',
      'listbox','menuitem','menuitemcheckbox','menuitemradio','row','rowheader',
      'switch','tab','treeitem',
    ]).has(role);
    return {haspopup, expanded};
  }
  switch (el.tagName) {
    case 'BUTTON':
      return {haspopup: true, expanded: true};
    case 'SUMMARY':
      return {haspopup: false, expanded: true};
    case 'A':
    case 'AREA':
      return el.hasAttribute('href')
        ? {haspopup: true, expanded: true}
        : {haspopup: false, expanded: false};
    case 'TEXTAREA':
      return {haspopup: true, expanded: false};
    case 'SELECT':
      return {haspopup: false, expanded: true};
    default:
      return {haspopup: false, expanded: false};
  }
}

const wrapperEl = shallowRef<HTMLSpanElement | null>(null);
const textEl = shallowRef<HTMLElement | null>(null);
const triggerEl = shallowRef<HTMLElement | null>(null);

/** 官方 `mergeIds`：调用方 id 在前，卡片 id 在后；都为空时 undefined。 */
function mergeIds(...ids: (string | null | undefined)[]): string | undefined {
  const kept = ids.filter(Boolean) as string[];
  return kept.length > 0 ? kept.join(' ') : undefined;
}

/** 元素触发器的 ARIA 原值（卸载/替换时恢复）。 */
let triggerOwn: {
  haspopup: string | null;
  controls: string | null;
  expanded: string | null;
} | null = null;
let triggerSupport: {haspopup: boolean; expanded: boolean} | null = null;
let unnamedExistingDescribedBy: string | null = null;
let restoreDescribedBy: (() => void) | null = null;
let restorePopup: (() => void) | null = null;

function syncTrigger(): void {
  const candidate = textEl.value ?? wrapperEl.value?.firstElementChild;
  const element = isHTMLElement(candidate) ? candidate : null;
  if (element === triggerEl.value) return;
  triggerEl.value = element;
  hoverCard.ref(element);
  wireElementAttributes(element === textEl.value ? null : element);
}

watch([wrapperEl, textEl], ([wrapper], _, cleanup) => {
  syncTrigger();
  const Observer = wrapper?.ownerDocument.defaultView?.MutationObserver;
  if (!wrapper || !Observer) return;
  const observer = new Observer(syncTrigger);
  observer.observe(wrapper, {childList: true});
  cleanup(() => observer.disconnect());
}, {flush: 'post'});

watch(() => Boolean(props.label), () => {
  if (triggerEl.value !== textEl.value) wireElementAttributes(triggerEl.value);
}, {flush: 'post'});

// ---- 元素触发器的 ARIA 连线（官方 applyPopupTriggerAttributes 语义） -------
function wireElementAttributes(el: HTMLElement | null): void {
  restoreDescribedBy?.();
  restoreDescribedBy = null;
  restorePopup?.();
  restorePopup = null;
  triggerOwn = null;
  triggerSupport = null;
  if (!el) return;

  const own = {
    haspopup: el.getAttribute('aria-haspopup'),
    controls: el.getAttribute('aria-controls'),
    expanded: el.getAttribute('aria-expanded'),
  };
  triggerOwn = own;
  triggerSupport = popupSupport(el);

  if (props.label) {
    restorePopup = () => {
      for (const [name, value] of [
        ['aria-haspopup', own.haspopup],
        ['aria-controls', own.controls],
        ['aria-expanded', own.expanded],
      ] as const) {
        if (value == null) el.removeAttribute(name);
        else el.setAttribute(name, value);
      }
    };
  } else {
    const existing = el.getAttribute('aria-describedby');
    unnamedExistingDescribedBy = existing;
    restoreDescribedBy = () => {
      if (existing) el.setAttribute('aria-describedby', existing);
      else el.removeAttribute('aria-describedby');
    };
  }
  syncTriggerAria();
}

/** 官方每次渲染同步 popup 属性 + aria-describedby。 */
function syncTriggerAria(): void {
  const el = triggerEl.value;
  if (!el || el === textEl.value) return;
  const own = triggerOwn ?? {
    haspopup: null,
    controls: null,
    expanded: null,
  };
  const support = triggerSupport ?? popupSupport(el);
  if (props.label) {
    // 具名：role 支持时 aria-haspopup="dialog"，aria-expanded 随开关；
    // aria-controls 只在打开时合并卡片 id（关闭时退回调用方自己的值）。
    const haspopup = support.haspopup ? 'dialog' : own.haspopup;
    if (haspopup != null && haspopup !== '') {
      el.setAttribute('aria-haspopup', haspopup);
    } else {
      el.removeAttribute('aria-haspopup');
    }
    const controls = open.value ? mergeIds(own.controls, id) : own.controls;
    if (controls != null && controls !== '') {
      el.setAttribute('aria-controls', controls);
    } else {
      el.removeAttribute('aria-controls');
    }
    const expanded = support.expanded ? String(open.value) : own.expanded;
    if (expanded != null && expanded !== '') {
      el.setAttribute('aria-expanded', expanded);
    } else {
      el.removeAttribute('aria-expanded');
    }
    return;
  }
  // 未具名：卡片是 role="group"，触发器保留既有描述并在其后带上卡片 id
  //（官方 #5049 的既有关系；卡片关闭时也保留）。
  const describedBy = mergeIds(unnamedExistingDescribedBy, id);
  if (describedBy) el.setAttribute('aria-describedby', describedBy);
  else el.removeAttribute('aria-describedby');
}

watch(open, () => syncTriggerAria(), {flush: 'post'});

onBeforeUnmount(() => {
  hoverCard.ref(null);
  restoreDescribedBy?.();
  restorePopup?.();
});

defineExpose({
  isOpen: open,
  show: hoverCard.show,
  hide: hoverCard.hide,
  id,
});
</script>

<style>
@layer astryx-base {
  /* ---- wrapperContents / wrapperInline（官方 HoverCard.stylex.ts） -------- */
  .astryx-hover-card__wrapper {
    display: contents;
  }
  .astryx-hover-card__trigger--inline {
    display: inline;
  }

  /* ---- hoverIndication --------------------------------------------------- */
  .astryx-hover-card__trigger--hover-indication {
    text-decoration-line: underline;
    text-decoration-style: dashed;
    text-decoration-color: var(--color-border-emphasized);
    text-underline-offset: var(--spacing-0-5);
  }

  /* ---- container：主题表面（背景/圆角/阴影） ----------------------------- */
  /* 与 hoverCard.css 的 side-effect 副本逐条一致（后者供 useHoverCard 消费者）。 */
  .astryx-hover-card {
    color: var(--color-text-primary);
    background-color: var(--color-background-surface);
    --_hovercard-radius: var(--radius-container);
    border-radius: var(--_hovercard-radius);
    box-shadow: var(--shadow-med);
  }

  /* ---- content：内边距 --------------------------------------------------- */
  .astryx-hover-card__content {
    display: block;
    padding-top: var(--spacing-3);
    padding-bottom: var(--spacing-3);
    padding-inline-start: var(--spacing-3);
    padding-inline-end: var(--spacing-3);
  }
}
</style>
