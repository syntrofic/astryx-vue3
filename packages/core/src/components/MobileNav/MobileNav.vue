<template>
  <dialog
    ref="dialogEl"
    v-bind="dialogAttrs()"
    :class="dialogClasses"
    data-astryx-layer-root=""
    :aria-label="navigationLabel"
    :data-testid="getDataTestId(props)"
    @click="handleDialogClick"
    @cancel="handleCancel"
    @pointerdown.capture="backdrop.onPointerDownCapture"
    @pointerup.capture="backdrop.onPointerUpCapture"
    @pointercancel.capture="backdrop.onPointerCancelCapture">
    <ModalAnnounceProvider :dialog="dialogEl" :is-open="isPresented">
      <LayerDepthProvider>
        <LayerContentBoundary>
          <div
            ref="drawerEl"
            :tabindex="-1"
            v-bind="drawerTheme"
            :class="drawerClasses"
            :style="drawerWidthStyle">
            <div :class="headerClasses">
              <Heading
                v-if="isStringHeader"
                :level="2"
                :class="headerTextClass">{{ props.header }}</Heading>
              <slot v-else name="header"><RenderNode :node="props.header" /></slot>
              <Button
                variant="ghost"
                :label="closeNavigationLabel"
                :is-icon-only="true"
                @click="requestClose">
                <template #icon><Icon icon="close" size="sm" color="inherit" /></template>
              </Button>
            </div>
            <nav
              :aria-labelledby="ariaLabelledBy"
              :aria-label="navigationLabel"
              :class="contentClass">
              <slot />
            </nav>
          </div>
        </LayerContentBoundary>
      </LayerDepthProvider>
    </ModalAnnounceProvider>
  </dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/MobileNav/MobileNav.tsx（819 行）

/**
 * @file MobileNav.vue
 * @input isOpen / onOpenChange / header / width / side / label / data-testid
 * @output 移动导航抽屉：原生 `<dialog>` + `showModal()` 顶层渲染（浏览器提供
 *   ::backdrop、焦点陷阱与滚动锁），标题 + 关闭按钮 + 可滚动导航内容；
 *   AppShell 内由上下文管理开关，独立使用时受控
 * @position MobileNav 模块核心组件（TopNav 抽屉模式 / AppShell 移动抽屉复用）。
 *
 * DOM（SSR 关闭态，逐字符对齐官方）：
 * ```
 * <dialog id="…" class="astryx-mobile-nav astryx-mobile-nav__dialog …" data-side="end"
 *         aria-label="Navigation">
 *   <div class="astryx-mobile-nav-drawer astryx-mobile-nav__drawer …" data-side="end"
 *        tabindex="-1" style="--astryx-mobile-nav-width:320px">
 *     <div class="header"><h2 class="astryx-heading …">Header</h2><button …close…/></div>
 *     <nav class="content" aria-label="Navigation">…</nav>
 *   </div>
 * </dialog>
 * ```
 *
 * 抽屉和遮罩由 CSS 过渡驱动。原生 dialog 保持展示，直到按主题时长安排的
 * close() 恢复焦点。缺少 CSS 过渡的环境使用共享 animator 兜底。
 *
 * 跨 AppShell 断点的宿主卸载及真机触摸路径仍需核对。
 */
defineOptions({name: 'MobileNav', inheritAttrs: false});

import {getDataTestId} from '../../utils/getDataTestId';
import {notifyTopLayerEntry, useModalOutlet} from '../Layer/modalOutlet';
import {holdInput} from '../Layer/inputHold';
import {holdEntranceInput} from '../Layer/holdEntranceInput';
import {useBackdropPress} from '../Layer/useBackdropPress';
import {useLayerDismissal} from '../Layer/useLayerDismissal';
import {useFocusRegionContainment} from '../../composables/useFocusTrap';
import {isHTMLElement} from '../../composables/nodeType';
import {
  focusForLastInput,
  focusForLastInputTemporarily,
  isLayerFocusStranded,
  restoreLayerFocus,
  trackLayerFocus,
  type LayerFocusRecord,
} from '../../utils/focusReturn';
import {trackInteractionModalityIn} from '../../utils/interactionModality';
import {isCoarsePointer} from '../../composables/mediaQuery';
import {ModalAnnounceProvider} from '../../composables/ModalAnnounceProvider';
import {LayerContentBoundary, LayerDepthProvider} from '../Layer/layerScopedContext';
import {computed, mergeProps, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch, type Component, type VNodeChild} from 'vue';
import {themeProps, toStyle, type XStyle} from '../../utils';
import {useAppShellMobile} from '../AppShell';
import {Button} from '../Button';
import {Heading} from '../Heading';
import {Icon} from '../Icon';
import {useScrollLock} from '../../composables/useScrollLock';
import {mobileNavCloseDelay, useMobileNavMotion} from './mobileNavMotion';
import {themeReducesMotion} from '../../motion/themeReducesMotion';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/MobileNav/MobileNav.generated';
import RenderNode, {isRenderableValue} from './renderNode';

registerEnglishFallback(english);

const props = withDefaults(defineProps<{
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  header?: VNodeChild | Component;
  width?: number;
  side?: 'start' | 'end' | 'auto';
  label?: string;
  className?: string;
  xstyle?: XStyle;
  'data-testid'?: string;
  onClick?: (event: MouseEvent) => void;
}>(), {
  isOpen: undefined,
  width: 320,
  side: 'auto',
  label: undefined,
});

const emit = defineEmits<{
  (e: 'openChange', isOpen: boolean): void;
  (e: 'update:open', isOpen: boolean): void;
}>();

const attrs = useAttrs();
const appShellMobile = useAppShellMobile();
const fallbackId = useId();
const dialogId = computed(() => appShellMobile.mobileNavId || fallbackId);
const dialogEl = ref<HTMLDialogElement | null>(null);
const drawerEl = ref<HTMLElement | null>(null);

const isOpen = computed(() => props.isOpen ?? appShellMobile.isMobileNavOpen);
const isStringHeader = computed(() => typeof props.header === 'string');
// ===== i18n（官方 generated-english/MobileNav 同名 key） =====
const t = useComponentTranslator();
const closeNavigationLabel = computed(() =>
  t('@astryx.mobileNav.closeNavigation'),
);
const navigationLabel = computed(
  () =>
    props.label ??
    (typeof props.header === 'string'
      ? props.header
      : t('@astryx.mobileNav.navigation')),
);

// side='auto' 时按打开瞬间的 opener 位置解析；SSR 默认 'end'（官方同初始值）。
const autoSide = ref<'start' | 'end'>('end');
const resolvedSide = computed(() => (props.side === 'auto' ? autoSide.value : props.side));

// Shared animator fallback for hosts without CSS transitions.
const drawerMotion = useMobileNavMotion({
  dialog: () => dialogEl.value,
  drawer: () => drawerEl.value,
  isStart: () => resolvedSide.value === 'start',
});

const dialogTheme = computed(() =>
  themeProps('mobile-nav', {side: resolvedSide.value}),
);
const drawerTheme = computed(() =>
  themeProps('mobile-nav-drawer', {side: resolvedSide.value}),
);
function dialogAttrs() {
  return mergeProps(dialogTheme.value, {id: dialogId.value, class: props.className, style: toStyle(props.xstyle)}, attrs);
}
const ariaLabelledBy = computed(() =>
  attrs['aria-labelledby'] == null ? undefined : String(attrs['aria-labelledby']),
);

// ===== 类名 =====
const dialogClasses = computed(() =>
  [
    'astryx-mobile-nav__dialog',
    'astryx-mobile-nav__backdrop',
    isOpen.value && 'astryx-mobile-nav__backdrop-open',
    isModalActive.value && 'astryx-mobile-nav__open',
  ]
    .filter(Boolean)
    .join(' '),
);
const drawerClasses = computed(() => {
  const isStart = resolvedSide.value === 'start';
  return [
    'astryx-mobile-nav__drawer',
    isStart && 'astryx-mobile-nav__drawer-start',
    !isStart && 'astryx-mobile-nav__drawer-end',
    isOpen.value && isStart && 'astryx-mobile-nav__drawer-start-open',
    isOpen.value && !isStart && 'astryx-mobile-nav__drawer-end-open',
  ]
    .filter(Boolean)
    .join(' ');
});
const headerClasses = computed(() =>
  [
    'astryx-mobile-nav__header',
    !isRenderableValue(props.header) && 'astryx-mobile-nav__header-no-title',
  ]
    .filter(Boolean)
    .join(' '),
);
const headerTextClass = 'astryx-mobile-nav__header-text';
const contentClass = 'astryx-mobile-nav__content';
const drawerWidthStyle = computed(() => ({
  '--astryx-mobile-nav-width': `${props.width}px`,
}));

// ===== 开关状态 =====
const isPresented = ref(false);
const isModalActive = computed(() => isOpen.value || isPresented.value);
let focusRecord: LayerFocusRecord | null = null;
let releaseEntrance: (() => void) | null = null;
let pendingExit: ReturnType<typeof setTimeout> | null = null;
let presenceRevision = 0;
useScrollLock(isModalActive);
useFocusRegionContainment(dialogEl, isModalActive);
useModalOutlet(dialogEl, () => isPresented.value);
watch(dialogEl, (dialog, _, cleanup) => {
  if (dialog) cleanup(trackInteractionModalityIn(dialog.ownerDocument));
}, {flush: 'post'});
const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: isModalActive,
  getContainer: () => dialogEl.value,
  onDismiss: () => { if (isOpen.value) requestClose(); },
});

function clearPendingExit() {
  if (pendingExit !== null) {
    clearTimeout(pendingExit);
    pendingExit = null;
  }
}

function setOpen(next: boolean): void {
  // 有调用方回调时，`emit('openChange')` 本身就是这一次回调；没有回调时
  // 才回退到 AppShell 上下文。手动先调 prop 会让同一个打开/关闭动作通知两遍。
  if (props.onOpenChange == null) {
    if (next) appShellMobile.openMobileNav();
    else appShellMobile.closeMobileNav();
  }
  emit('openChange', next);
  emit('update:open', next);
}

function requestClose(): void {
  setOpen(false);
}

function closeNativeDialog(dialog: HTMLDialogElement): void {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

function closeAndRestoreFocus(dialog: HTMLDialogElement): void {
  const record = focusRecord;
  focusRecord = null;
  const wasStranded = record !== null && isLayerFocusStranded(record);
  if (dialog.open) closeNativeDialog(dialog);
  isPresented.value = false;
  if (record) restoreLayerFocus(record, {wasStranded, warnsWhenNothingQualifies: false});
}

function resolveAutoSide(dialog: HTMLDialogElement): void {
  const doc = dialog.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  const active = doc.activeElement as HTMLElement | null;
  const ids = [dialogId.value, dialogEl.value?.id].filter(Boolean) as string[];
  const hasOpenerFocus =
    active != null && active !== doc.body && !dialog.contains(active);
  const trigger = hasOpenerFocus && active
    ? active
    : Array.from(
        doc.querySelectorAll<HTMLElement>('[aria-controls]'),
      ).find(el =>
        (el.getAttribute('aria-controls') ?? '')
          .split(/\s+/)
          .some(token => token !== '' && ids.includes(token)),
      );
  if (trigger == null) return;
  const rect = trigger.getBoundingClientRect();
  const triggerCenter = rect.left + rect.width / 2;
  const isRtl =
    trigger.closest('[dir="rtl"]') != null || doc.documentElement.dir === 'rtl';
  const half = view.innerWidth / 2;
  const isInStartHalf = isRtl ? triggerCenter > half : triggerCenter < half;
  autoSide.value = isInStartHalf ? 'start' : 'end';
}

const MAX_EXIT_MS = 550;

function syncDialogOpen(): void {
  const dialog = dialogEl.value;
  if (!dialog) return;
  const revision = ++presenceRevision;
  clearPendingExit();
  releaseEntrance?.();
  releaseEntrance = null;

  const view = dialog.ownerDocument.defaultView;
  const reducesMotion = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true ||
    themeReducesMotion(dialog);
  // holdEntranceInput observes the running transitions through getAnimations().
  const usesTransitions = typeof drawerEl.value?.getAnimations === 'function' &&
    view?.CSS?.supports?.('transition-property', 'transform') === true;
  if (isOpen.value) {
    if (!dialog.open) {
      if (props.side === 'auto') resolveAutoSide(dialog);
      const owner = dialog.ownerDocument;
      const doc = owner.hasFocus() ? owner : document;
      const active = doc.activeElement;
      focusRecord = trackLayerFocus({
        getLayer: () => dialog,
        opener: isHTMLElement(active) && active !== doc.body ? active : null,
        doc,
        isFocusMovedInOnOpen: true,
        focus: element => focusForLastInputTemporarily(element, {preventScroll: true}),
      });
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
        notifyTopLayerEntry();
      } else {
        dialog.setAttribute('open', '');
      }
      if (drawerEl.value) focusForLastInput(drawerEl.value);
    }
    isPresented.value = true;
    if (usesTransitions || reducesMotion) {
      releaseEntrance = holdEntranceInput(dialog, {entrance: drawerEl.value, capMs: MAX_EXIT_MS});
      return;
    }
    const entrance = drawerMotion.enter();
    if (entrance && isCoarsePointer(dialog.ownerDocument.defaultView)) {
      const timeout = new Promise<void>(resolve => setTimeout(resolve, MAX_EXIT_MS));
      releaseEntrance = holdInput(dialog, {
        until: Promise.race([entrance.finished, timeout]),
        scope: 'viewport',
      });
    }
    return;
  }

  if (!dialog.open) return;
  function finish() {
    if (presenceRevision !== revision || isOpen.value || !dialog?.open) return;
    clearPendingExit();
    closeAndRestoreFocus(dialog);
  }
  if (usesTransitions || reducesMotion) {
    // Close while the modal is still rendered, even under WebKit where
    // discrete display transitions may not hold the layer until close().
    const duration = view?.getComputedStyle(dialog).transitionDuration ?? '';
    pendingExit = setTimeout(finish, mobileNavCloseDelay(duration, reducesMotion));
    return;
  }
  const exit = drawerMotion.exit();
  if (!exit) {
    finish();
    return;
  }
  pendingExit = setTimeout(finish, MAX_EXIT_MS);
  void exit.then(finish);
}

onMounted(syncDialogOpen);
watch(isOpen, syncDialogOpen, {flush: 'post'});
onBeforeUnmount(() => {
  presenceRevision += 1;
  clearPendingExit();
  releaseEntrance?.();
  releaseEntrance = null;
  const dialog = dialogEl.value;
  if (dialog?.open) closeAndRestoreFocus(dialog);
});

const backdrop = useBackdropPress(requestClose, () => isOpen.value);

function handleDialogClick(event: MouseEvent): void {
  backdrop.onClick(event);
  props.onClick?.(event);
}

function handleCancel(event: Event): void {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  if (isOpen.value && shouldDismissOnCloseRequest()) requestClose();
}

defineExpose({
  el: dialogEl,
  isOpen,
  show: () => setOpen(true),
  hide: () => setOpen(false),
});

</script>

<style>
@layer astryx-base {
  /* src/MobileNav/MobileNav.tsx :: layerTextReset.reset + layerStructureReset.reset + dialog
     （官方 dialog 先组合两个共享 reset，再组合 styles.dialog） */
  .astryx-mobile-nav__dialog {
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    font-weight: var(--text-body-weight);
    line-height: var(--text-body-leading);
    font-style: normal;
    text-align: start;
    text-align-last: auto;
    text-indent: 0;
    text-transform: none;
    letter-spacing: normal;
    word-spacing: normal;
    text-shadow: none;
    white-space: normal;
    word-break: normal;
    overflow-wrap: normal;
    hyphens: manual;
    --step-connector-gap: initial;
    --_astryx-text-overflow-wrap: initial;
    position: fixed;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    max-width: none;
    max-height: none;
    inset: 0;
    width: 100vw;
    height: 100dvh;
    background-color: transparent;
    overflow: clip;
    overscroll-behavior: contain;
    touch-action: pinch-zoom;
    outline: none;
    display: none;
    transition-property: display;
    transition-duration: var(--duration-medium);
    transition-behavior: allow-discrete;
  }

  /* src/MobileNav/MobileNav.tsx :: open */
  .astryx-mobile-nav__dialog.astryx-mobile-nav__open {
    display: flex;
  }

  /* src/MobileNav/MobileNav.tsx :: backdrop */
  .astryx-mobile-nav__backdrop::backdrop {
    background-color: var(--color-overlay);
    opacity: var(--astryx-mobile-nav-backdrop-opacity, 0);
    transition-property: opacity;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  /* src/MobileNav/MobileNav.tsx :: backdropOpen */
  .astryx-mobile-nav__backdrop.astryx-mobile-nav__backdrop-open::backdrop {
    opacity: var(--astryx-mobile-nav-backdrop-opacity, 1);
  }
  @starting-style {
    .astryx-mobile-nav__backdrop.astryx-mobile-nav__backdrop-open::backdrop {
      opacity: 0;
    }
  }

  /* src/MobileNav/MobileNav.tsx :: drawer */
  .astryx-mobile-nav__drawer {
    transition-property: transform;
    transition-duration: calc(var(--duration-medium) * (1 - var(--_astryx-reduced-motion, 0)) + 0.01s * var(--_astryx-reduced-motion, 0));
    transition-timing-function: var(--ease-standard);
    position: absolute;
    top: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    background-color: var(--color-background-surface);
    color: var(--color-text-primary);
    box-sizing: border-box;
    overflow: hidden;
    outline: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-mobile-nav__backdrop::backdrop,
    .astryx-mobile-nav__drawer {
      transition-duration: 0.01s;
    }
  }

  /* src/MobileNav/MobileNav.tsx :: width（动态值 → CSS 变量 + 类规则，ADR-4） */
  .astryx-mobile-nav__drawer {
    width: var(--astryx-mobile-nav-width);
    max-width: 85vw;
  }

  /* src/MobileNav/MobileNav.tsx :: drawerStart */
  .astryx-mobile-nav__drawer-start {
    inset-inline-start: 0;
    border-inline-end-width: var(--border-width);
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
    transform: translateX(-100%);
  }
  .astryx-mobile-nav__drawer-start:is([dir='rtl'] *) {
    transform: translateX(100%);
  }

  /* src/MobileNav/MobileNav.tsx :: drawerStartOpen */
  .astryx-mobile-nav__drawer.astryx-mobile-nav__drawer-start-open {
    transform: translateX(0);
  }

  /* src/MobileNav/MobileNav.tsx :: drawerEnd */
  .astryx-mobile-nav__drawer-end {
    inset-inline-end: 0;
    border-inline-start-width: var(--border-width);
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
    transform: translateX(100%);
  }
  .astryx-mobile-nav__drawer-end:is([dir='rtl'] *) {
    transform: translateX(-100%);
  }

  /* src/MobileNav/MobileNav.tsx :: drawerEndOpen */
  .astryx-mobile-nav__drawer.astryx-mobile-nav__drawer-end-open {
    transform: translateX(0);
  }
  @starting-style {
    .astryx-mobile-nav__drawer.astryx-mobile-nav__drawer-start-open,
    .astryx-mobile-nav__drawer.astryx-mobile-nav__drawer-end-open:is([dir='rtl'] *) {
      transform: translateX(-100%);
    }
    .astryx-mobile-nav__drawer.astryx-mobile-nav__drawer-end-open,
    .astryx-mobile-nav__drawer.astryx-mobile-nav__drawer-start-open:is([dir='rtl'] *) {
      transform: translateX(100%);
    }
  }

  /* src/MobileNav/MobileNav.tsx :: header */
  .astryx-mobile-nav__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: var(--spacing-12);
    padding-inline: var(--spacing-2);
    flex-shrink: 0;
    border-bottom-width: var(--border-width);
    border-bottom-style: solid;
    border-bottom-color: var(--color-border);
  }

  /* src/MobileNav/MobileNav.tsx :: headerNoTitle */
  .astryx-mobile-nav__header.astryx-mobile-nav__header-no-title {
    justify-content: flex-end;
  }

  /* src/MobileNav/MobileNav.tsx :: headerText */
  .astryx-mobile-nav__header-text {
    margin-inline-start: var(--spacing-1);
  }

  /* src/MobileNav/MobileNav.tsx :: content */
  .astryx-mobile-nav__content {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    touch-action: pan-y pinch-zoom;
    padding-inline: var(--spacing-2);
    padding-block: var(--spacing-2);
  }
}
</style>
