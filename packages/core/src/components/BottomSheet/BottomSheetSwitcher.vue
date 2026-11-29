<template>
  <div ref="flowEl" :class="flowClass">
    <!-- 官方 `{children}`：React 的 children 是 prop。Vue 默认插槽优先；
         无插槽时回退到 children prop（目录树/factory 以 prop 形式传子节点，
         与 ButtonGroup 的 GroupContent 同款）。 SSR 因此渲染出每个 step 的
         hidden dialog（官方同款），而不是空宿主。 -->
    <slot><SwitcherChildren /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheetSwitcher.tsx（1162 行，最小可用子集）

/**
 * @file BottomSheetSwitcher.vue
 * @input activeSheet / onActiveSheetChange / hasScrim / 插槽（多个 BottomSheet step）
 * @output flow 包裹（`display: contents`；非模态时 `fixed` 隔离层）+
 *   BottomSheetSwitcherContext：把 activeSheet 分发给内部 step。
 * @position 已废弃的 step 控制器（官方注释：优先用多个独立 BottomSheet + isOpen）；
 *   Vue 版保留 step 呈现和模态出口交接。
 *
 * 已登记裁剪（TEMP-PENDING，见 docs/parity/BottomSheetSwitcher.md）：
 * - 合成 close 事件。
 * - 与其他原生模态深层交错时的顶层重排。
 */

import {computed, defineComponent, nextTick, onBeforeUnmount, provide, ref, shallowRef, useAttrs, watch} from 'vue';
import {returnFocusForLastInput} from '../../utils/focusReturn';
import type {BottomSheetSwitcherPhase} from './BottomSheetSwitcher.context';
import {isHTMLElement, useIsHydrating} from '../../composables';
import {containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {mergeRefs} from '../../composables/useMergedRefs';
import {useModalOutlet} from '../Layer/modalOutlet';
import {BottomSheetSwitcherContext} from './BottomSheetSwitcher.context';
import {getBottomSheetBeneath, hasBottomSheetAbove} from './bottomSheetStack';
import type {BottomSheetSwitcherProps} from './BottomSheet.types';

defineOptions({name: 'AstryxBottomSheetSwitcher', inheritAttrs: false});

const props = withDefaults(defineProps<BottomSheetSwitcherProps>(), {
  hasScrim: true,
  onActiveSheetChange: undefined,
  onCancel: undefined,
  children: undefined,
});

const isHydrating = useIsHydrating();
// 官方 `{children}` 的 Vue 投影：props.children 作为无插槽时的回退内容
// （ButtonGroup 的 GroupContent 同款）。
const SwitcherChildren = defineComponent({setup: () => () => props.children});
const activeSheet = computed(() =>
  isHydrating.value ? null : (props.activeSheet ?? null),
);
const flowEl = ref<HTMLDivElement | null>(null);
const flowKey = {};
const outletDialog = shallowRef<HTMLDialogElement | null>(null);
const outletIsLatest = ref(true);
const suppliesModalOutlet = computed(() => props.hasScrim && activeSheet.value != null);
useModalOutlet(outletDialog, () => suppliesModalOutlet.value, () => outletIsLatest.value, 'bottom-sheet');
watch(suppliesModalOutlet, supplies => {
  if (!supplies) outletDialog.value = null;
}, {flush: 'sync'});

const attrs = useAttrs();
const entering = ref<string | null>(null);
const retained = ref<string | null>(null);
const retainedPhase = ref<BottomSheetSwitcherPhase>('hidden');
const offset = ref(0);
const lastHost = ref<string | null>(null);
const dialogRevision = ref(0);
const dialogs = new Map<string, HTMLDialogElement>();
const panels = new Map<string, HTMLElement>();
let flowOpener: HTMLElement | null = null;
let needsOpener = false;
let hasPresentedFlow = false;
let hadFocusAtClose = false;
let closingStack: FlowFocusStack | undefined;

function holdsFocus(active: Element | null): boolean {
  return active != null &&
    (containsAlongFlatTree(flowEl.value, active) ||
      [...dialogs.values()].some(dialog => containsAlongFlatTree(dialog, active)));
}

watch(activeSheet, (next, previous) => {
  const last = previous ?? null;
  if (next === last) return;
  if (next !== null) closingStack = undefined;
  if (last && next === null) {
    hadFocusAtClose = holdsFocus(deepActiveElementFor(dialogs.get(last) ?? flowEl.value));
  }
  if (next && !last && retained.value === null) needsOpener = true;
  retained.value = last ?? retained.value;
  retainedPhase.value = retained.value === null ? 'hidden' : next == null ? 'exiting' : 'covered';
  entering.value = next;
  if (next) {
    lastHost.value = next;
    // Keep the previous outlet only until the next step has had a chance
    // to present. Unknown step IDs must not leave an outgoing outlet active.
    void nextTick(() => {
      if (activeSheet.value === next && !dialogs.get(next)?.open) outletDialog.value = null;
    });
  }
  offset.value = 0;
  // Back can promote a step that had been retained while the last step entered.
  if (retained.value === next) {
    retained.value = null;
    retainedPhase.value = 'hidden';
  }
}, {flush: 'sync', immediate: true});

function complete(sheetId: string, phase: BottomSheetSwitcherPhase): void {
  if (phase === 'entering' && entering.value === sheetId) {
    entering.value = null;
    if (retainedPhase.value === 'covered') retainedPhase.value = 'fading';
  } else if (phase === 'aligning' && retained.value === sheetId) {
    retainedPhase.value = entering.value === null ? 'fading' : 'covered';
  } else if (retained.value === sheetId &&
      (phase === 'fading' || phase === 'exiting') && phase === retainedPhase.value) {
    retained.value = null;
    retainedPhase.value = 'hidden';
  }
}

function readAlignment(): void {
  const next = entering.value == null ? undefined : panels.get(entering.value);
  const previous = retained.value == null ? undefined : panels.get(retained.value);
  if (!next || !previous || retainedPhase.value !== 'covered') return;
  const delta = Math.max(0, previous.getBoundingClientRect().height - next.getBoundingClientRect().height);
  if (delta > 1) {
    offset.value = delta;
    retainedPhase.value = 'aligning';
  }
}

interface FlowFocusStack {
  covered: boolean;
  revealed: ReturnType<typeof getBottomSheetBeneath>;
}

function restoreFlowFocus(): void {
  if (!hasPresentedFlow || activeSheet.value !== null || retained.value !== null ||
      [...dialogs.values()].some(dialog => dialog.open || isPopoverShown(dialog))) return;
  const opener = flowOpener;
  flowOpener = null;
  hasPresentedFlow = false;
  const heldFocus = hadFocusAtClose;
  hadFocusAtClose = false;
  const stack = closingStack;
  closingStack = undefined;
  if (props.hasScrim && stack) {
    if (stack.covered) return;
    const {revealed} = stack;
    if (revealed?.element.isConnected && revealed.element.open &&
        (!opener?.isConnected || !containsAlongFlatTree(revealed.element, opener))) {
      revealed.focus();
      return;
    }
  }
  if (!opener?.isConnected) return;
  if (!props.hasScrim) {
    const doc = opener.ownerDocument;
    const active = deepActiveElementFor(opener);
    if (!heldFocus || (active != null && active !== doc.body && !holdsFocus(active))) return;
  }
  if (props.hasScrim) opener.focus({preventScroll: true});
  else returnFocusForLastInput(opener);
}

function isPopoverShown(dialog: HTMLDialogElement): boolean {
  try { return dialog.matches(':popover-open'); }
  catch { return false; }
}

onBeforeUnmount(() => {
  const opener = flowOpener;
  flowOpener = null;
  if (!props.hasScrim && !holdsFocus(deepActiveElementFor(opener))) return;
  void nextTick(() => {
    if (opener?.isConnected && deepActiveElementFor(opener) === opener.ownerDocument.body) {
      returnFocusForLastInput(opener);
    }
  });
});

// 官方 switcher 把 className/style/xstyle 应用到每个 step 的 dialog。
const dialogProps = computed(() => ({
  id: attrs.id,
  'data-testid': attrs['data-testid'],
  className: props.className,
  style: props.style,
  xstyle: props.xstyle,
}));

const hostSheet = computed(() => {
  void dialogRevision.value;
  return activeSheet.value ?? retained.value ??
    (lastHost.value && dialogs.has(lastHost.value) ? lastHost.value : dialogs.keys().next().value ?? null);
});
const dialog = computed(() => {
  void dialogRevision.value;
  return hostSheet.value == null ? null : dialogs.get(hostSheet.value) ?? null;
});
// Vue's template ref exposes the component. dialogRef follows the native host
// directly, preserving cleanup semantics across a step handoff.
watch([dialog, () => props.dialogRef], ([host, target], _previous, onCleanup) => {
  if (!host || !target) return;
  if (typeof target === 'function') {
    const cleanup = target(host);
    onCleanup(typeof cleanup === 'function' ? cleanup : () => { target(null); });
    return;
  }
  const assign = mergeRefs(target);
  assign(host);
  onCleanup(() => assign(null));
}, {flush: 'post'});
defineExpose({el: dialog, dialog});

provide(BottomSheetSwitcherContext, {
  flowKey,
  get activeSheet() {
    return activeSheet.value;
  },
  get hasScrim() {
    return props.hasScrim;
  },
  requestClose: () => props.onActiveSheetChange?.(null),
  onCancel: event => props.onCancel?.(event),
  registerSheetDialog(sheetId, element) {
    if (element) dialogs.set(sheetId, element);
    else {
      const removed = dialogs.get(sheetId);
      dialogs.delete(sheetId);
      if (removed && outletDialog.value === removed) outletDialog.value = null;
      if (retained.value === sheetId) {
        retained.value = null;
        retainedPhase.value = 'hidden';
        void nextTick(restoreFlowFocus);
      }
    }
    dialogRevision.value++;
  },
  updateModalOutlet(sheetId, element, isLatest) {
    if (!suppliesModalOutlet.value || sheetId !== activeSheet.value || !element.open) return;
    outletIsLatest.value = isLatest;
    outletDialog.value = element;
  },
  registerSheetPanel(sheetId, panel) {
    if (panel) panels.set(sheetId, panel);
    else panels.delete(sheetId);
  },
  beforePresent(sheetId) {
    const host = dialogs.get(sheetId) ?? flowEl.value;
    const focused = deepActiveElementFor(host);
    if (needsOpener) {
      hasPresentedFlow = true;
      flowOpener = isHTMLElement(focused) && focused !== host?.ownerDocument.body ? focused : null;
      needsOpener = false;
    }
    void nextTick(readAlignment);
  },
  afterHide(stackKey) {
    // Snapshot before an unmount unregisters the closing step's stack entry.
    if (props.hasScrim && activeSheet.value === null) {
      closingStack = {
        covered: hasBottomSheetAbove(stackKey),
        revealed: getBottomSheetBeneath(stackKey),
      };
    }
    void nextTick(restoreFlowFocus);
  },
  getReturnTarget: () => flowOpener,
  complete,
  alignmentOffset: sheetId => retained.value === sheetId ? offset.value : 0,
  ownsScrim: sheetId => (retained.value ?? activeSheet.value) === sheetId,
  getSheetPhase(sheetId) {
    if (activeSheet.value === sheetId) return entering.value === sheetId ? 'entering' : 'active';
    return retained.value === sheetId ? retainedPhase.value : 'hidden';
  },
  isHostSheet: (sheetId: string) => hostSheet.value === sheetId,
  get dialogProps() {
    return dialogProps.value;
  },
});

const flowClass = computed(() =>
  [
    'astryx-bottom-sheet-switcher__flow',
    !props.hasScrim && (activeSheet.value != null || retained.value != null) && 'astryx-bottom-sheet-switcher--non-modal',
  ]
    .filter(Boolean)
    .join(' '),
);

</script>

<style>
@layer astryx-base {
  /* 官方 styles.flow：scrim flow 的 dialogs 在 top layer，包裹层无盒子 */
  .astryx-bottom-sheet-switcher__flow {
    display: contents;
  }

  /* 官方 styles.flowNonModal：show() 非模态 flow 的隔离层 */
  .astryx-bottom-sheet-switcher--non-modal {
    display: block;
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    isolation: isolate;
    z-index: 1000;
  }
}
</style>
