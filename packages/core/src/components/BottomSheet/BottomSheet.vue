<template>
  <dialog
    ref="dialogEl"
    v-bind="dialogAttrs"
    :class="dialogClass"
    :style="dialogStyle"
    @cancel="handleCancel"
    @click="handleDialogClick">
    <template v-if="isSwitcherItem">
      <div
        ref="positionerEl"
        class="astryx-bottom-sheet__positioner"
        :class="{
          'astryx-bottom-sheet__positioner--top': isInteractive,
          'astryx-bottom-sheet__positioner--aligning': phase === 'aligning' || phase === 'fading' || phase === 'covered',
        }"
        :style="switcherPositionerStyle"
        :hidden="!isPresented"
        :aria-hidden="isBlocked ? 'true' : undefined"
        :inert="isBlocked ? true : undefined">
        <BottomSheetPanel
          v-bind="panelAttrs"
          ref="panelEl"
          :state="panelState"
          :is-entry-settled="isStepEntrySettled"
          :is-swipe-dismiss-allowed="isInteractive && purpose === 'info'"
          :is-dismiss-requested-open="isInteractive"
          :height="height"
          :label="label"
          :padding="padding"
          :snap-points="snapPoints"
          :xstyle="xstyle"
          :class-name="panelClassName"
          :style="panelStyle"
          :is-open-requested="isInteractive"
          :is-page-scroll-locked="hasScrim"
          @dismiss="requestClose"
          @scrim-fade="handleScrimFade"
          @scrim-opacity="handleScrimOpacity"
          @motion-start="handleMotionStart"
          @motion-complete="handleMotionComplete">
          <ModalAnnounceProvider :dialog="dialogEl" :is-open="isPresented && hasScrim">
            <LayerContentBoundary>
              <BottomSheetHostBoundary :is-open="isInteractive"><slot /></BottomSheetHostBoundary>
            </LayerContentBoundary>
          </ModalAnnounceProvider>
        </BottomSheetPanel>
      </div>
    </template>
    <BottomSheetPanel
      v-else
      v-bind="panelAttrs"
      ref="panelEl"
      :state="panelState"
      :is-entry-settled="isEntrySettled"
      :is-swipe-dismiss-allowed="purpose === 'info'"
      :is-dismiss-requested-open="isOpen"
      :height="height"
      :label="label"
      :padding="padding"
      :snap-points="snapPoints"
      :xstyle="xstyle"
      :class-name="panelClassName"
      :style="panelStyle"
      :is-open-requested="isPresented"
      :is-page-scroll-locked="shouldPresent && hasScrim"
      @dismiss="requestClose"
      @scrim-fade="handleScrimFade"
      @scrim-opacity="handleScrimOpacity"
      @entry-settled="releaseSettled"
      @motion-start="handleMotionStart"
      @motion-complete="handleMotionComplete">
      <ModalAnnounceProvider :dialog="dialogEl" :is-open="isOpen && hasScrim">
        <LayerContentBoundary>
          <BottomSheetHostBoundary :is-open="isOpen"><slot /></BottomSheetHostBoundary>
        </LayerContentBoundary>
      </ModalAnnounceProvider>
    </BottomSheetPanel>
    <BottomSheetEdgeTint v-if="shouldPresent" />
  </dialog>
</template>


<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/BottomSheet/BottomSheet.tsx（1384 行）
// 宿主结构对齐官方：standalone 的呈现 / 栈视图 / replace / 退出全部由
// bottomSheetStack 注册表驱动（官方 bottomSheetStack.ts 逐字移植）。

/**
 * @file BottomSheet.vue
 * @input label / isOpen + onOpenChange（standalone）或 sheetId（switcher step）/
 *   height / snapPoints / hasScrim / purpose / padding / xstyle / className /
 *   style + 默认插槽
 * @output 原生 `<dialog>` 承载的底部面板：模态（showModal + ::backdrop +
 *   滚动锁 + 焦点包含）或非模态（manual popover / show()）；panel 的 DOM 由
 *   BottomSheetPanel 复刻官方 SSR 结构。
 * @position 遮罩层家族；BottomSheetSwitcher 内作为 step 复用同一实现。
 *
 * 关键行为（对齐官方注释）：
 * - 服务端/水合首帧关闭；水合后首次打开「静默」（无升起动画）。
 * - 呈现由注册表驱动：host 在 post-flush 提交中注册，注册表按打开顺序
 *   showModal / 校正顶层顺序 / 报告 view（isTop/depth/ownsScrim/isBlocked/
 *   replacedMotion…），host 只按 view 渲染。
 * - replace：同一提交内一开一关且交互源自关闭 sheet 内时，注册表配对；
 *   panel 的运动报告（motionStart/motionComplete）驱动 covered→aligning→
 *   fading 交接。
 * - 关闭保留 panel 到退出运动完成，然后再离开原生宿主（hideSheetHost）。
 *
 * Vue 适配偏差（见 docs/parity/BottomSheet.md）：
 * - 官方以 React 提交为批次、passive effect 封批；Vue 依赖注册表内的
 *   microtask 兜底封批（一个 flush 级联 = 一个批次）。
 * - switcher step 逐个注册（官方为 flow 单条目录树层级）；switcher 已废弃。
 */

import {useModalOutlet} from '../Layer/modalOutlet';
import {holdInput} from '../Layer/inputHold';
import {ModalAnnounceProvider} from '../../composables/ModalAnnounceProvider';
import {LayerContentBoundary} from '../Layer/layerScopedContext';
import {
  computed,
  inject,
  isRef,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toValue,
  useAttrs,
  watch,
  type CSSProperties,
} from 'vue';
import {isHTMLElement, useFocusRegionContainment, useIsHydrating, useScrollLock} from '../../composables';
import {containsAlongFlatTree, deepActiveElementFor} from '../../composables/flatTree';
import {cx, toStyle, type XStyle} from '../../utils';
import {provideLayerDepth, resolveAnchor, useLayerDepth, useLayerDismissal} from '../Layer';
import BottomSheetPanel, {type BottomSheetPanelMotion, type BottomSheetPanelState} from './BottomSheetPanel.vue';
import BottomSheetEdgeTint from './BottomSheetEdgeTint.vue';
import {BottomSheetEscapeContext} from './bottomSheetEscape';
import {BottomSheetHostBoundary, BottomSheetHostContext} from './BottomSheetHostBoundary';
import {BottomSheetSwitcherContext, type BottomSheetSwitcherPhase} from './BottomSheetSwitcher.context';
import {capturePressFocus, prePressOpener, prepareFocusRepairOnRemoval, returnFocusForLastInput} from '../../utils/focusReturn';
import {useInteractionModalityTracking} from '../../utils/interactionModality';
import {
  BOTTOM_SHEET_STACK_DEFAULT_VIEW,
  cancelScrimWrite,
  closeDialogKeepingFocus,
  focusSheetPanel,
  getBottomSheetBeneath,
  hideSheetHost,
  isClosingTogether,
  isSheetHostPresented,
  presentStepModally,
  presentWithClearScrim,
  registerBottomSheet,
  reportBottomSheetMotion,
  reportClosedTogether,
  setBottomSheetOpen,
  showSheetHostNonModal,
  writeScrimOpacity,
  type BottomSheetScrimWrite,
  type BottomSheetStackView,
} from './bottomSheetStack';
import type {BottomSheetRuntimeProps} from './BottomSheet.types';
import {useSettledOpen} from './useSettledOpen';

defineOptions({name: 'AstryxBottomSheet', inheritAttrs: false});

const props = withDefaults(defineProps<BottomSheetRuntimeProps>(), {
  height: 'capped',
  hasScrim: true,
  purpose: 'info',
  padding: undefined,
  snapPoints: undefined,
  isOpen: undefined,
  onOpenChange: undefined,
  finalFocusRef: undefined,
  sheetId: undefined,
});

const emit = defineEmits<{
  'update:isOpen': [isOpen: boolean];
  openChange: [isOpen: boolean];
}>();

const attrs = useAttrs();
const switcher = inject(BottomSheetSwitcherContext, null);
const escapeDismiss = inject(BottomSheetEscapeContext, true);
const isSwitcherItem = computed(
  () => switcher != null && typeof props.sheetId === 'string' && props.sheetId.length > 0,
);

const isHydrating = useIsHydrating();
const hostOpen = BottomSheetHostContext.inject();
const isOpen = computed(
  () =>
    isSwitcherItem.value || props.isOpen == null
      ? false
      : props.isOpen && (hostOpen?.value ?? true) && !isHydrating.value,
);
const {settled, release: releaseSettled} = useSettledOpen(
  () => props.isOpen === true,
  () => isOpen.value,
  false,
);
const isEntrySettled = computed(() => settled.value && isOpen.value);

const sheetId = computed(() => String(props.sheetId ?? ''));
const hasScrim = computed(() =>
  isSwitcherItem.value ? switcher?.hasScrim ?? props.hasScrim : props.hasScrim,
);
const phase = computed<BottomSheetSwitcherPhase>(() =>
  isSwitcherItem.value
    ? switcher!.getSheetPhase(sheetId.value)
    : isOpen.value
      ? 'active'
      : presented.value
        ? 'exiting'
        : 'hidden',
);
const isInteractive = computed(() =>
  isSwitcherItem.value ? phase.value === 'active' || phase.value === 'entering' : isOpen.value,
);

// ---- 呈现状态（官方：呈现比受控 prop 长寿） ------------------------------------
// 关闭中的 sheet 保持挂载与原生宿主，直到退出运动完成（或 replace 交接结束）
// 才清除。打开翻转在渲染期派生（Vue：sync watch 在重渲染前落定）；关闭翻转
// 由宿主自身的运动完成事件结束。
const presented = ref(isOpen.value);
watch(isOpen, open => {
  if (open) presented.value = true;
}, {flush: 'sync'});
const shouldPresent = computed(() =>
  isSwitcherItem.value ? phase.value !== 'hidden' : isOpen.value || presented.value,
);
const isPresented = computed(() =>
  isSwitcherItem.value ? phase.value !== 'hidden' : presented.value,
);

// ---- 栈视图（注册表报告；首个绘制帧已带正确视图） ------------------------------
const stackKey = {};
const stackView = shallowRef<BottomSheetStackView>(BOTTOM_SHEET_STACK_DEFAULT_VIEW);
const scrimWrite: BottomSheetScrimWrite = {frame: null};
let scrimFadeDuration: string | null = null;

// 官方 isCloseSettled：只有布局/提交阶段知道这次关闭是否配成 replace。
// 注册表应答前 panel 保持打开姿态（先渲染退出姿态会启动退出过渡，反转时
// 就会 snap）。每次 isOpen 变化都重启该标志；报告关闭的提交 watcher 落定它。
const isCloseSettled = ref(false);
watch(isOpen, () => { isCloseSettled.value = false; }, {flush: 'sync'});

// 官方 isReplaced：关闭且被同批打开的 sheet 替换——panel 保留（留下、对齐、
// 淡出）而不是滑出。
const isReplaced = computed(
  () => !isOpen.value && presented.value && stackView.value.replacedMotion != null,
);

// 官方 panelState 逐字投影。
const panelState = computed<BottomSheetPanelState>(() => {
  if (isSwitcherItem.value) {
    switch (phase.value) {
      case 'active':
        return {kind: 'open', entering: false};
      case 'entering':
        return {kind: 'open', entering: true};
      case 'covered':
      case 'aligning':
      case 'fading':
        return {
          kind: 'retained',
          motion: phase.value,
          alignmentOffset: switcher?.alignmentOffset(sheetId.value) ?? 0,
        };
      case 'exiting':
        return {kind: 'exiting'};
      default:
        return {kind: 'hidden'};
    }
  }
  if (isOpen.value) return {kind: 'open', entering: stackView.value.isReplacing};
  if (isReplaced.value) {
    return {
      kind: 'retained',
      motion: stackView.value.replacedMotion ?? 'covered',
      alignmentOffset: stackView.value.alignmentOffset,
    };
  }
  if (presented.value) {
    return isCloseSettled.value ? {kind: 'exiting'} : {kind: 'open', entering: false};
  }
  return {kind: 'hidden'};
});

// 官方：isInactive = covered/aligning/fading/exiting（hidden 不在其中——从未
// 呈现的 step 不 inert，positioner 的 hidden 属性已经藏起内容）；
// isBlocked = isInactive || (hasScrim && stackView.isBlocked)。
const isBlocked = computed(
  () =>
    (isSwitcherItem.value &&
      (phase.value === 'covered' ||
        phase.value === 'aligning' ||
        phase.value === 'fading' ||
        phase.value === 'exiting')) ||
    (hasScrim.value && stackView.value.isBlocked),
);
const ownsSwitcherScrim = computed(() => switcher?.ownsScrim(sheetId.value) === true);
const switcherPositionerStyle = computed(() => ({
  '--_sheet-switcher-alignment': `${switcher?.alignmentOffset(sheetId.value) ?? 0}px`,
}));
const isStepEntrySettled = computed(() => false);

// ---- 元素 refs / 焦点目标 ------------------------------------------------------
const dialogEl = ref<HTMLDialogElement | null>(null);
const modality = useInteractionModalityTracking();
watch(dialogEl, (dialog, _previous, onCleanup) => onCleanup(modality.ref(dialog)), {flush: 'post'});
const panelEl = ref<InstanceType<typeof BottomSheetPanel> | null>(null);
const positionerEl = ref<HTMLDivElement | null>(null);
let triggerElement: HTMLElement | null = null;
let hadFocusAtClose = false;

function panelElement(): HTMLElement | null {
  return resolveAnchor(panelEl.value);
}

function finalFocusTarget(): HTMLElement | null {
  const target = 'finalFocusRef' in props ? props.finalFocusRef : null;
  if (isRef(target)) return resolveAnchor(target.value);
  return resolveAnchor(target && 'current' in target ? target.current : target);
}

// 官方 getReturnTarget：sheet 关闭整个栈时焦点回到显式 final focus，否则 opener。
function getReturnTarget(): HTMLElement | null {
  if (isSwitcherItem.value) return switcher?.getReturnTarget() ?? null;
  return finalFocusTarget() ?? triggerElement;
}

// ---- scrim 写入（官方 writeScrimFade / scrim opacity 回调） --------------------
function handleScrimFade(fade: {durationMs: number; easing: string} | null): void {
  const dialog = dialogEl.value;
  if (!dialog) return;
  const {style} = dialog;
  const currentDuration = style.getPropertyValue('--_sheet-scrim-duration');
  if (!fade) {
    // 只擦掉本 host 写的 fade；之后堆叠写的 0s pin 保留。
    if (scrimFadeDuration !== null && currentDuration === scrimFadeDuration) {
      style.removeProperty('--_sheet-scrim-duration');
      style.removeProperty('--_sheet-scrim-easing');
    }
    scrimFadeDuration = null;
    return;
  }
  if (!hasScrim.value || currentDuration === '0s') return;
  if (isSwitcherItem.value ? !ownsSwitcherScrim.value : stackView.value.isStacked && !stackView.value.ownsScrim) return;
  scrimFadeDuration = `${fade.durationMs}ms`;
  style.setProperty('--_sheet-scrim-duration', scrimFadeDuration);
  style.setProperty('--_sheet-scrim-easing', fade.easing);
}

function handleScrimOpacity(opacity: number): void {
  const dialog = dialogEl.value;
  if (dialog == null || !hasScrim.value) return;
  // 只有 backdrop 是可见 scrim 的 sheet 变薄它；压在它上面的 sheet 的
  // backdrop 是透明的，拖拽不能让它显形。
  if (isSwitcherItem.value ? !ownsSwitcherScrim.value : stackView.value.isStacked && !stackView.value.ownsScrim) return;
  dialog.style.setProperty('--_sheet-scrim-opacity', String(opacity));
}

function writeScrim(opacity: '0' | '1'): void {
  writeScrimOpacity(dialogEl.value, opacity, scrimWrite);
}

function scrimOpacityForView(view: BottomSheetStackView): '0' | '1' {
  return view.isStacked && !view.ownsScrim ? '0' : '1';
}

// ---- 注册表登记（官方 standalone 的 layout effect 契约） ------------------------
// sheet 在呈现期间加入注册表。模态 sheet 由注册表展示 dialog（按打开顺序，
// 绘制前修正同批并列）、登上顶层时移入焦点、报告视图。非模态 sheet 自成
// 一组：作为 manual popover 展示，永不堆叠/后退，只与其它非模态 sheet 配对
// replace。switcher step 也逐个登记（官方为 flow 单条层级，见头注偏差），
// 但不带 replaceable——官方明确 switcher step 永不参与 replace 配对。
watch(
  () => [shouldPresent.value, hasScrim.value] as const,
  ([present, _modal], _previous, onCleanup) => {
    if (!present || isSwitcherItem.value) return;
    const dialog = dialogEl.value;
    // 移除打开的 dialog 不会触发 close，焦点会落回页面。提交后若移除丢了
    // 焦点，修复把它送到 close 该去的地方。
    const repairOnRemoval =
      dialog == null ? null : prepareFocusRepairOnRemoval(dialog, {keepRestingFocus: true});
    const isModal = hasScrim.value;
    const leave = registerBottomSheet(
      {
        key: stackKey,
        getElement: () => dialogEl.value,
        show: () => {
          const host = dialogEl.value;
          if (host == null || isSheetHostPresented(host)) return;
          if (triggerElement == null) {
            const doc = host.ownerDocument;
            capturePressFocus(doc);
            const active = doc.activeElement as HTMLElement | null;
            // WebKit 在按压瞬间把已聚焦的 button blur 到 body（mousedown 默认
            // 动作），此时读 activeElement 只能拿到页面根；按官方焦点归还契约
            // 回补按压前的焦点快照。其它引擎快照永不启用（activeElement 仍正确）。
            triggerElement =
              active != null && active !== doc.body && active !== doc.documentElement
                ? active
                : (prePressOpener(doc) ?? active);
          }
          if (!hasScrim.value) {
            showSheetHostNonModal(host, panelElement());
            return;
          }
          host.style.setProperty('--_sheet-scrim-opacity', scrimOpacityForView(stackView.value));
          if (isSwitcherItem.value) {
            presentStepModally(host);
            return;
          }
          if (typeof host.showModal === 'function') host.showModal();
          else host.open = true;
        },
        hide: () => closeDialogKeepingFocus(dialogEl.value),
        focus: reason => focusSheetPanel(panelElement(), reason, hasScrim.value),
        getReturnTarget,
        onView: view => {
          stackView.value = view;
          // 谁拥有 scrim 是栈的决定；拥有者变化无淡入淡出（见
          // writeScrimOpacity）。被替换的 sheet 保住自己拥有的 scrim 直到
          // 替换者接管；scrim 被打开的 sheet 接管的关闭中 sheet 同样即刻
          // 放下自己的 backdrop；独自拥有 scrim 的关闭中 sheet 淡出它。
          if (isSwitcherItem.value) {
            writeSwitcherScrim();
            return;
          }
          if (isOpen.value || view.replacedMotion != null) {
            writeScrim(scrimOpacityForView(view));
          } else if (view.isScrimTakenOver) {
            writeScrim('0');
          }
        },
        ...(isSwitcherItem.value
          ? {}
          : {
              replaceable: {
                getPanel: panelElement,
                getOpener: () => triggerElement,
                setOpener: opener => {
                  triggerElement = opener;
                },
                finish: () => {
                  // 注册表已关闭 dialog；焦点留在替换它的 sheet 里，流程的
                  // opener 也是。
                  triggerElement = null;
                  presented.value = false;
                },
              },
            }),
      },
      isSwitcherItem.value ? isInteractive.value : isOpen.value,
      isModal,
    );
    onCleanup(() => {
      // 在注册表放开下面的 sheet 之前读取。焦点若已被人移到页面 body 就
      // 留在那里：这次移除并没有丢它。
      if (repairOnRemoval != null && isSheetHostPresented(dialog)) {
        const returnTarget = getReturnTarget();
        const revealed = hasScrim.value && !isSwitcherItem.value ? getBottomSheetBeneath(stackKey) : null;
        repairOnRemoval(() => {
          // 下面的 sheet 也走了，它自己的修复为整个栈返回焦点。
          if (revealed != null && !revealed.element.isConnected) return;
          if (
            revealed != null &&
            (returnTarget == null || !containsAlongFlatTree(revealed.element, returnTarget))
          ) {
            revealed.focus();
          } else if (returnTarget != null && returnTarget.isConnected) {
            returnFocusForLastInput(returnTarget);
          }
        });
      }
      leave();
    });
  },
  {flush: 'post', immediate: true},
);

// 官方 isOpen 提交 effect：报告受控开合；捕获关闭瞬间的焦点位置；注册表
// 拿到本次提交全部 sheet 的报告后，未配成 replace 的关闭从此算退出。
// 必须在登记 watcher 之后创建（同一 flush 内按创建顺序执行）。
watch(
  () => [isSwitcherItem.value ? isInteractive.value : isOpen.value] as const,
  ([open]) => {
    if (!open) {
      // 关闭瞬间焦点在哪里。关闭中的 sheet 尚未 inert，焦点还没移动。
      const dialog = dialogEl.value;
      hadFocusAtClose = dialog != null && containsAlongFlatTree(dialog, deepActiveElementFor(dialog));
    }
    if (shouldPresent.value && !isSwitcherItem.value) {
      setBottomSheetOpen(stackKey, open);
    }
    if (!open && !isSwitcherItem.value) {
      isCloseSettled.value = true;
    }
  },
  {flush: 'post'},
);

// ---- 运动报告（官方 handleMotionStart / handleMotionComplete） -----------------
function handleMotionStart(motion: BottomSheetPanelMotion): void {
  if (isSwitcherItem.value) return;
  reportBottomSheetMotion(stackKey, 'start', motion);
}

function handleMotionComplete(motion: BottomSheetPanelMotion): void {
  if (isSwitcherItem.value) {
    // switcher 的相位机由 step 的运动完成推进（运动名与完成的相位同名）。
    switcher?.complete(sheetId.value, motion);
    return;
  }
  // replace 交接的运动（replacer 的入场、被替换 sheet 的对齐与淡出）由
  // 注册表排序。
  reportBottomSheetMotion(stackKey, 'complete', motion);
  if (motion !== 'exiting' || isOpen.value) return;
  // 在打开的 sheet 底下从代码关闭的 sheet 把焦点留在原地：顶层 sheet 里。
  // 它自己的 close 不能把焦点拉回 dialog 记录的元素，也不移到别处。
  if (hasScrim.value && stackView.value.depth > 0) {
    closeDialogKeepingFocus(dialogEl.value);
    presented.value = false;
    triggerElement = null;
    return;
  }
  // 与栈内其它 sheet 一起关闭（「全部关闭」）：注册表在最后一个 dialog
  // 离开后统一返回一次焦点。
  if (hasScrim.value && isClosingTogether(stackKey)) {
    closeDialogKeepingFocus(dialogEl.value);
    presented.value = false;
    triggerElement = null;
    reportClosedTogether(stackKey);
    return;
  }
  const dialog = dialogEl.value;
  if (dialog != null) {
    hideSheetHost(dialog);
  }
  presented.value = false;
  // 原生 close 可能在目标上显示焦点环，清掉；环只在键盘输入后出现。
  // 若下方还有打开的 sheet：opener 在该 sheet 内则焦点给它，否则给那个
  // sheet 的 panel。非模态 sheet 只在焦点仍在 sheet 内时才还给 opener
  // （页面一直是活的，人可能先把焦点挪走了）。
  const revealed = hasScrim.value ? getBottomSheetBeneath(stackKey) : null;
  const returnTarget =
    finalFocusTarget() ??
    (hasScrim.value || hadFocusAtClose ? triggerElement : null);
  if (
    revealed != null &&
    (returnTarget == null || !containsAlongFlatTree(revealed.element, returnTarget))
  ) {
    revealed.focus();
  } else if (returnTarget != null && returnTarget.isConnected) {
    returnFocusForLastInput(returnTarget);
  }
  triggerElement = null;
}

// ---- scrim 静止态（官方 scrim layout effect） -----------------------------------
// 打开时每个栈一层可见 backdrop（压在拥有者上面的 sheet 保持自己的
// backdrop 透明；退出中重开把拥有者的带回来），退出过程中淡出。
watch(
  [isOpen, presented, isReplaced, shouldPresent],
  () => {
    const dialog = dialogEl.value;
    if (dialog == null || !hasScrim.value || isSwitcherItem.value) return;
    if (isOpen.value || isReplaced.value) {
      dialog.style.setProperty('--_sheet-scrim-opacity', scrimOpacityForView(stackView.value));
    } else if (presented.value) {
      dialog.style.setProperty('--_sheet-scrim-opacity', '0');
    }
  },
  {flush: 'post'},
);

// ---- 退出输入保持（官方 holdInput：isExitHeld 期间） ------------------------------
// 退出中的 sheet 仍在屏上但不接受输入；焦点留在内部时仅 Tab 通过。
const isExitHeld = computed(() =>
  isSwitcherItem.value
    ? false
    : !isOpen.value && presented.value && !isReplaced.value && isCloseSettled.value,
);
watch(
  isExitHeld,
  (held, _previous, onCleanup) => {
    if (!held) return;
    const dialog = dialogEl.value;
    if (dialog == null) return;
    const release = holdInput(dialog, {
      until: new Promise<never>(() => {}),
      scope: 'layer',
      focus: 'kept-inside',
    });
    onCleanup(release);
  },
  {flush: 'post'},
);

onBeforeUnmount(() => {
  cancelScrimWrite(scrimWrite);
  handleScrimFade(null);
  triggerElement = null;
});

// WebKit 按压落焦偏差：捕获监听必须早于任何按压就位——show() 里再装时
// 打开 sheet 的那次按压已经把焦点 blur 走了。挂载即装（幂等，每文档一次）。
onMounted(() => {
  const doc = dialogEl.value?.ownerDocument ?? null;
  if (doc) capturePressFocus(doc);
});

// ---- switcher step：相位驱动的呈现 ----------------------------------------------
function writeSwitcherScrim(): void {
  const dialog = dialogEl.value;
  if (!isSwitcherItem.value || !hasScrim.value || !dialog) return;
  const owns = ownsSwitcherScrim.value &&
    (!stackView.value.isStacked || stackView.value.ownsScrim || !isInteractive.value);
  writeScrimOpacity(dialog, owns ? '1' : '0', scrimWrite);
}

watch(
  [phase, dialogEl],
  ([step, dialog], previous, onCleanup) => {
    if (!isSwitcherItem.value || !dialog || !switcher) return;
    const id = sheetId.value;
    if (step === 'hidden') {
      handleScrimFade(null);
      if (isSheetHostPresented(dialog)) {
        hideSheetHost(dialog);
      }
      switcher.afterHide(stackKey);
      return;
    }
    if (!isSheetHostPresented(dialog)) {
      switcher.beforePresent(id);
      if (hasScrim.value) {
        const needsClearScrim = !ownsSwitcherScrim.value;
        if (needsClearScrim) {
          presentWithClearScrim(dialog);
        } else {
          presentStepModally(dialog);
        }
      } else {
        showSheetHostNonModal(dialog, panelElement());
      }
      if (step === 'active' || step === 'entering') {
        focusSheetPanel(panelElement(), 'open', hasScrim.value);
      }
    }
    writeSwitcherScrim();
    onCleanup(() => {});
  },
  {flush: 'post', immediate: true},
);
watch([dialogEl, sheetId], ([dialog, id], _previous, onCleanup) => {
  if (!isSwitcherItem.value || !dialog || !switcher) return;
  switcher.registerSheetDialog(id, dialog);
  onCleanup(() => switcher.registerSheetDialog(id, null));
}, {flush: 'post'});
watch([panelEl, sheetId], ([_panel, id], _previous, onCleanup) => {
  if (!isSwitcherItem.value || !switcher) return;
  switcher.registerSheetPanel(id, panelElement());
  onCleanup(() => switcher.registerSheetPanel(id, null));
}, {flush: 'post'});

// ---- 关闭栈 / 滚动锁 / 焦点包含 ---------------------------------------------------
function requestClose(): void {
  if (isSwitcherItem.value) {
    switcher!.requestClose();
    return;
  }
  emit('update:isOpen', false);
  emit('openChange', false);
}

const isEscapeAllowed = computed(
  () => isInteractive.value && toValue(escapeDismiss) && props.purpose !== 'required',
);
function dismissOnEscape(): void {
  if (isEscapeAllowed.value) requestClose();
}
const {shouldDismissOnCloseRequest} = useLayerDismissal({
  isActive: () => isPresented.value,
  escapeBehavior: () => isEscapeAllowed.value ? 'close' : 'block',
  onDismiss: dismissOnEscape,
  getContainer: () => dialogEl.value,
  // 被覆盖的 sheet 在屏上但永远不是按键的对象；replace 中的 sheet 同样让位。
  isPresent: () =>
    isSheetHostPresented(dialogEl.value) &&
    !stackView.value.isCovered &&
    stackView.value.replacedMotion == null,
});
useScrollLock(() => shouldPresent.value && hasScrim.value);
useFocusRegionContainment(
  dialogEl,
  () => isInteractive.value && hasScrim.value && !stackView.value.isBlocked,
);
provideLayerDepth(useLayerDepth());

// ---- attrs / 类名 / 样式 ---------------------------------------------------------
const panelAttrs = computed<Record<string, unknown>>(() => {
  const {class: _class, style: _style, ...rest} = attrs as Record<string, unknown>;
  return rest;
});
const panelClassName = computed(() =>
  cx(props.className, attrs.class as string | undefined),
);
const panelStyle = computed(() =>
  toStyle(
    attrs.style as CSSProperties | undefined,
    props.style as CSSProperties | undefined,
  ),
);
const dialogProps = computed(() => (switcher?.dialogProps ?? {}) as Record<string, unknown>);
const isExiting = computed(() => !isOpen.value && presented.value);
const isInert = computed(() =>
  isSwitcherItem.value
    ? isBlocked.value
    : (isExiting.value && isReplaced.value) || stackView.value.isBlocked,
);
const dialogClass = computed(() =>
  cx(
    'astryx-bottom-sheet__dialog',
    dialogProps.value.class as string | undefined,
    shouldPresent.value && 'astryx-bottom-sheet__dialog--open',
    shouldPresent.value && 'astryx-bottom-sheet__dialog--panel-host',
    hasScrim.value && 'astryx-bottom-sheet__dialog--scrim',
    hasScrim.value && isEntrySettled.value && 'astryx-bottom-sheet__dialog--scrim-settled',
    hasScrim.value && isExiting.value && !isReplaced.value && 'astryx-bottom-sheet__dialog--scrim-closing',
    !hasScrim.value && 'astryx-bottom-sheet__dialog--non-modal',
    // 官方 stackPositionerStyles：被覆盖的 sheet 以 dialog（standalone）为
    // positioner 后退；stack 运动样式在呈现期间保留以便回退也动画。
    stackView.value.isStacked && 'astryx-bottom-sheet__positioner--stack-motion',
    stackView.value.depth === 1 && 'astryx-bottom-sheet__positioner--receded-1',
    stackView.value.depth >= 2 && 'astryx-bottom-sheet__positioner--receded-2',
  ),
);
const dialogStyle = computed(() =>
  toStyle(
    dialogProps.value.xstyle as XStyle,
    dialogProps.value.style as CSSProperties | undefined,
  ),
);
const dialogAttrs = computed<Record<string, unknown>>(() => {
  const out: Record<string, unknown> = {
    'aria-label': props.label,
    'data-astryx-layer-root': '',
  };
  if (!hasScrim.value) out.popover = 'manual';
  if (isInert.value) {
    out.inert = true;
    out['aria-hidden'] = 'true';
  }
  if (hasScrim.value && (isSwitcherItem.value ? isInteractive.value : isOpen.value)) out['aria-modal'] = 'true';
  if (props.purpose === 'required' && hasScrim.value) out.role = 'alertdialog';
  if (hasScrim.value && !isSwitcherItem.value && stackView.value.isStacked) {
    // 官方 stackStateAttribute。
    out['data-sheet-stack'] = !isOpen.value
      ? (isReplaced.value ? 'replaced' : 'exiting')
      : stackView.value.isTop
        ? 'top'
        : 'covered';
    if (stackView.value.depth > 0) {
      out['data-sheet-stack-depth'] = stackView.value.depth;
    }
  }
  if (switcher?.isHostSheet(String(props.sheetId ?? ''))) {
    const hostId = dialogProps.value.id;
    if (hostId != null) out.id = hostId;
    const testId = dialogProps.value['data-testid'] ?? dialogProps.value.dataTestid;
    if (testId != null) out['data-testid'] = testId;
  }
  return out;
});

function handleCancel(event: Event): void {
  // 内部冒泡上来的 cancel 不是关闭请求（文件输入框取消选择器时也发），放过。
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  if (isSwitcherItem.value) {
    switcher?.onCancel(event);
    return;
  }
  if (shouldDismissOnCloseRequest()) dismissOnEscape();
}
function handleDialogClick(event: MouseEvent): void {
  if (hasScrim.value && event.target === event.currentTarget) {
    if (props.purpose === 'info') requestClose();
  }
}

defineExpose({
  /** 视觉面板元素（官方 ref 转发目标）。 */
  el: () => panelElement(),
  dialogEl,
});
useModalOutlet(
  dialogEl,
  () => (isSwitcherItem.value ? isInteractive.value : isOpen.value) && hasScrim.value,
  () => stackView.value.isTop,
  'bottom-sheet',
);
</script>

<style>
@layer astryx-base {
  /* 官方 styles.dialog：dialog 铺满视口，只做面板的定位宿主 */
  .astryx-bottom-sheet__dialog {
    position: fixed;
    inset: 0;
    width: 100dvw;
    height: 100dvh;
    max-width: none;
    max-height: none;
    margin: 0;
    padding: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    overflow: visible;
    display: none;
    outline: none;
  }

  .astryx-bottom-sheet__dialog--open {
    display: block;
  }

  .astryx-bottom-sheet__dialog--panel-host {
    display: flex;
    justify-content: center;
    align-items: flex-end;
  }

  .astryx-bottom-sheet__dialog--non-modal {
    pointer-events: none;
    width: 100%;
    height: 100%;
  }

  .astryx-bottom-sheet__dialog--non-modal .astryx-bottom-sheet {
    pointer-events: none;
  }

  .astryx-bottom-sheet__dialog--non-modal
    .astryx-bottom-sheet__positioner {
    pointer-events: none;
    width: 100%;
    height: 100%;
  }

  .astryx-bottom-sheet__dialog--non-modal.astryx-bottom-sheet__dialog--panel-host
    .astryx-bottom-sheet {
    pointer-events: auto;
  }

  .astryx-bottom-sheet__dialog--non-modal
    .astryx-bottom-sheet__positioner--top {
    z-index: 1;
  }

  /* 官方 styles.scrim / scrimSettled / scrimClosing */
  .astryx-bottom-sheet__dialog--scrim::backdrop {
    background-color: var(--color-overlay);
    opacity: var(--_sheet-scrim-opacity, 1);
    transition-property: opacity, display;
    transition-duration: var(--_sheet-scrim-duration, var(--duration-medium));
    transition-timing-function: var(--ease-standard);
    transition-behavior: allow-discrete;
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-bottom-sheet__dialog--scrim::backdrop {
      transition-duration: var(--_sheet-scrim-duration, 0.01s);
    }
  }

  @starting-style {
    .astryx-bottom-sheet__dialog--scrim-open::backdrop {
      opacity: 0;
    }
  }

  .astryx-bottom-sheet__dialog--scrim-settled::backdrop {
    transition-duration: 0.01s;
  }

  .astryx-bottom-sheet__dialog--scrim-closing::backdrop {
    transition-timing-function: var(--_sheet-scrim-easing, linear);
  }

  /* 官方 styles.positioner（switcher step） */
  .astryx-bottom-sheet__positioner {
    position: absolute;
    inset-inline: 0;
    bottom: 0;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }

  .astryx-bottom-sheet__positioner--aligning {
    transform: translateY(var(--_sheet-switcher-alignment, 0px));
    transition-property: transform;
    transition-duration: var(--duration-medium);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-bottom-sheet__positioner[hidden] {
    display: none;
  }

  .astryx-bottom-sheet__positioner--top {
    z-index: 1;
  }

  .astryx-bottom-sheet__positioner--stack-motion {
    transform-origin: 50% 0;
    transition-property: transform;
    transition-duration: calc(var(--duration-medium) * (1 - var(--_astryx-reduced-motion, 0)) + 0.01s * var(--_astryx-reduced-motion, 0));
    transition-timing-function: var(--ease-standard);
  }

  @media (prefers-reduced-motion: reduce) {
    .astryx-bottom-sheet__positioner--stack-motion {
      transition-duration: 0.01s;
    }
  }

  .astryx-bottom-sheet__positioner--receded-1 {
    transform: translateY(calc(-1 * var(--spacing-2))) scale(0.96);
  }

  .astryx-bottom-sheet__positioner--receded-2 {
    transform: translateY(calc(-2 * var(--spacing-2))) scale(0.92);
  }
}
</style>
