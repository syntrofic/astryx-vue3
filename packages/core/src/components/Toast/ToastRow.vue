<template>
  <div
    ref="rowEl"
    :data-toast-id="entry.id"
    class="astryx-toast__row"
    :class="rowClasses"
    @transitionend="handleTransitionEnd">
    <div
      class="astryx-toast__row-inner"
      :class="{'astryx-toast__row-inner--settled': isSettled && !isExiting}">
      <ToastCallerTheme :source="entry.callerTheme">
        <ToastSurface
          :type="resolved.type"
          :body="entry.options.body"
          :end-content="entry.options.endContent"
          :is-auto-hide="resolved.isAutoHide"
          :auto-hide-duration="resolved.autoHideDuration"
          :is-exiting="isExiting"
          :render-content="entry.options.renderContent"
          :gesture-direction="isReversed ? -1 : 1"
          :timer-key="entry.id"
          :announce="announce"
          :is-rendered-body-announcement="
            entry.options.renderContent == null && bodyText === ''
          "
          :has-entry-started="hasEntryStarted"
          @dismiss="handleDismiss" />
      </ToastCallerTheme>
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/ToastViewport.tsx（ToastRow，316–415 行）

/**
 * @file ToastRow.vue
 * @input entry / isExiting / isReversed / 视口播报通道
 * @output 堆栈里的一行：grid 行容器（开合动画 + 行间距 padding）+ 裁剪层 +
 *   Toast 卡片；`data-toast-id` 供焦点查询与退场完成回调
 * @position ToastViewport 私有行组件。
 *
 * 官方语义逐条保留：
 * - 行进入时 `@starting-style` 从 `grid-template-rows: 0fr` 展开；只有首次
 *   渲染才进入（`hasEntryStarted` 一旦置真就不再应用）；
 * - `transitionrun`/`transitioncancel` 监听行自己的 `grid-template-rows`：
 *   cancel 说明行被移到别的 modal outlet，直接标记为已展开；
 * - 退场时 `transitionend`（仅当前元素、仅 grid-template-rows）通知视口移除；
 * - 兜底视口的行回放调用方 Theme。
 */

import {computed, defineComponent, h, onBeforeUnmount, onMounted, provide, ref, watch, type PropType} from 'vue';
import {Theme} from '../../theme';
import {ThemeNestingContextKey} from '../../theme/useTheme';
import type {AnnounceFn} from '../../composables';
import {cx} from '../../utils';
import ToastSurface from './ToastSurface.vue';
import type {
  ToastDismissReason,
  ToastEntry,
  ToastType,
} from './Toast.types';
import {getContentText} from './toastMedia';

const ToastCallerTheme = defineComponent({
  name: 'AstryxToastCallerTheme',
  props: {
    source: Object as PropType<ToastEntry['callerTheme']>,
  },
  setup(props, {slots}) {
    // A fallback row is a local theme scope. It must not change the page theme.
    provide(ThemeNestingContextKey, true);
    return () => {
      const caller = props.source?.value;
      return caller
        ? h(Theme, {theme: caller.theme, mode: caller.mode}, slots)
        : slots.default?.();
    };
  },
});

defineOptions({name: 'AstryxToastRow'});

const props = defineProps<{
  entry: ToastEntry;
  isExiting: boolean;
  /** Top-anchored stacks grow downward and flip the row's drift and gap. */
  isReversed: boolean;
  announce?: AnnounceFn;
}>();

const emit = defineEmits<{
  (event: 'exited', id: string): void;
  (event: 'dismiss', id: string, reason: ToastDismissReason): void;
}>();

const rowEl = ref<HTMLDivElement | null>(null);
const isSettled = ref(false);
// Each move between modal outlets renders the row and its card again. Their
// starting styles must not apply then.
const hasEntryStarted = ref(false);

const resolved = computed(() => {
  const options = props.entry.options;
  const type: ToastType = options.type ?? 'info';
  return {
    type,
    isAutoHide:
      options.isAutoHide ?? (type === 'error' ? false : true),
    autoHideDuration: options.autoHideDuration ?? 5000,
  };
});

const bodyText = computed(() => getContentText(props.entry.options.body));

const rowClasses = computed(() =>
  cx(
    'astryx-toast__row',
    !hasEntryStarted.value && 'astryx-toast__row--entering',
    props.isReversed
      ? 'astryx-toast__row--from-top'
      : 'astryx-toast__row--from-bottom',
    props.isReversed
      ? 'astryx-toast__row--gap-reversed'
      : 'astryx-toast__row--gap',
    props.isExiting && 'astryx-toast__row--exiting',
  ),
);

function handleDismiss(reason: ToastDismissReason): void {
  emit('dismiss', props.entry.id, reason);
}

let reportedExit: string | undefined;
function notifyExited(id: string): void {
  if (!props.isExiting || props.entry.id !== id || reportedExit === id) return;
  reportedExit = id;
  emit('exited', id);
}

watch([rowEl, () => props.entry.id, () => props.isExiting], ([row, id, exiting], _previous, onCleanup) => {
  if (!row || !exiting || typeof row.getAnimations !== 'function') return;
  // A toast dismissed before its first paint can skip the grid transition.
  // Finish that exit even when the browser has no transitionend event to emit.
  const transitions = row.getAnimations().filter(animation =>
    'transitionProperty' in animation && animation.transitionProperty === 'grid-template-rows');
  let active = true;
  onCleanup(() => { active = false; });
  void Promise.allSettled(transitions.map(transition => transition.finished)).then(() => {
    if (active) notifyExited(id);
  });
}, {flush: 'post'});

function handleTransitionEnd(event: TransitionEvent): void {
  // `grid-template-rows` is not private to this wrapper — any descendant may
  // animate its own grid, and transitionend bubbles. Only the row's own
  // transition says the row has finished opening or collapsing.
  if (event.target !== event.currentTarget) {
    return;
  }
  if (event.propertyName !== 'grid-template-rows') {
    return;
  }
  if (props.isExiting) {
    notifyExited(props.entry.id);
    return;
  }
  // The row is fully open now. Release only the paint clip; the wrapper still
  // owns pointer events and restores the clip synchronously when dismissal
  // starts.
  isSettled.value = true;
  hasEntryStarted.value = true;
}

function onTransitionStart(event: TransitionEvent): void {
  if (event.target !== rowEl.value) {
    return;
  }
  if (event.propertyName !== 'grid-template-rows') {
    return;
  }
  hasEntryStarted.value = true;
  // A move cancels the entry, and the row then renders fully open. No
  // transition ends, so the row settles here.
  if (event.type === 'transitioncancel') {
    isSettled.value = true;
  }
}

onMounted(() => {
  const row = rowEl.value;
  if (row == null) {
    return;
  }
  row.addEventListener('transitionrun', onTransitionStart);
  row.addEventListener('transitioncancel', onTransitionStart);
});

onBeforeUnmount(() => {
  const row = rowEl.value;
  if (row == null) {
    return;
  }
  row.removeEventListener('transitionrun', onTransitionStart);
  row.removeEventListener('transitioncancel', onTransitionStart);
});
</script>
