// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, onMounted, ref, type Component, type VNode} from 'vue';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {ProgressBar} from '@syntrofic/core/ProgressBar';
import {Spinner} from '@syntrofic/core/Spinner';
import {ToastViewport, useToast} from '@syntrofic/core/Toast';
import {useAnnounce, type AnnouncePoliteness} from '@syntrofic/core/hooks';
import type {Fixture} from './storyCatalog';

function focusAnchor() {
  return h('button', {'data-a11y-relation': 'focus-anchor', type: 'button'}, 'Keep focus');
}

function readyMarker(isReady: boolean) {
  return h('span', {'data-a11y-ready': String(isReady), hidden: true});
}

function frame(children: VNode[]) {
  return h('div', [readyMarker(true), focusAnchor(), ...children]);
}

function transition(name: string, onClick: () => void) {
  return h('button', {'data-testid': `status-transition-${name}`, type: 'button', onClick}, name);
}

const PrimeLiveRegion = defineComponent({
  props: {politeness: {type: String as () => AnnouncePoliteness, required: true}},
  setup(props) {
    const announce = useAnnounce();
    const ready = ref(false);
    let firstFrame = 0;
    let secondFrame = 0;
    onMounted(() => {
      announce('Preparing status channel', props.politeness);
      firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => {
          announce('', props.politeness);
          ready.value = true;
        });
      });
    });
    onBeforeUnmount(() => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    });
    return () => readyMarker(ready.value);
  },
});

function story(name: string, binding: string, id: string, view: Component): Fixture {
  return {name, title: `${binding} — ${id}`, view};
}

function toastStory(name: string, type: 'info' | 'error', isTopLayer = false) {
  const message = type === 'error' ? 'Upload failed' : 'Changes saved';
  const replacement = type === 'error' ? 'Connection failed' : 'Profile updated';
  const politeness = type === 'error' ? 'assertive' : 'polite';
  const ToastButtons = defineComponent({
    setup() {
      const toast = useToast();
      const show = (body: string) => toast({body, type, uniqueID: `status-contract-${type}`, isAutoHide: false});
      return () => [
        transition('show', () => show(message)),
        transition('replace', () => show(replacement)),
        transition('repeat', () => show(message)),
      ];
    },
  });
  return story(name, 'Toast announcement channel', `toast-${type}-announcement${isTopLayer ? '-top-layer' : ''}`,
    defineComponent({setup: () => () => h(ToastViewport, {isTopLayer}, {
      default: () => [h(PrimeLiveRegion, {politeness}), focusAnchor(), h(ToastButtons)],
    })}));
}

function fieldStory(
  name: string, type: 'error' | 'warning' | 'success', variant: 'attached' | 'detached',
  message: string, replacement: string,
) {
  const politeness = type === 'error' ? 'assertive' : 'polite';
  return story(name, 'FieldStatus announcement channel', `field-status-${type}-${variant}`, defineComponent({
    setup() {
      const current = ref('');
      const version = ref(0);
      return () => [
        h(PrimeLiveRegion, {politeness}),
        focusAnchor(),
        transition('show', () => {current.value = message;}),
        transition('replace', () => {current.value = replacement;}),
        transition('repeat', () => {
          current.value = message;
          version.value++;
        }),
        h(FieldStatus, {key: version.value, type, variant, message: current.value}),
      ];
    },
  }));
}

function spinnerStory(name: string, isVisible: boolean) {
  const initial = isVisible ? 'Fetching data' : undefined;
  const replacement = isVisible ? 'Saving data' : 'Saving';
  return story(name, 'Spinner announcement channel', `spinner-${isVisible ? 'visible' : 'default'}-label-mounted`,
    defineComponent({
      setup() {
        const label = ref(initial);
        return () => frame([
          transition('show', () => {label.value = initial;}),
          transition('replace', () => {label.value = replacement;}),
          isVisible ? h(Spinner, {label: label.value ?? 'Fetching data'}) : h(Spinner, {'aria-label': label.value}),
        ]);
      },
    }));
}

function progressStory(
  name: string, id: string,
  {initial = 'loading', progressValue = 40, completionValue = 100, max = 100, withMark = false}:
    {initial?: 'loading' | number; progressValue?: number; completionValue?: number; max?: number; withMark?: boolean} = {},
) {
  return story(name, 'ProgressBar', id, defineComponent({
    setup() {
      const progress = ref<'loading' | number>(initial);
      return () => frame([
        transition('progress', () => {progress.value = progressValue;}),
        transition('complete', () => {progress.value = completionValue;}),
        h(ProgressBar, {
          label: 'Upload progress', isIndeterminate: progress.value === 'loading',
          value: typeof progress.value === 'number' ? progress.value : 0, max,
          marks: withMark ? [{value: 75, label: 'Target'}] : undefined,
        }),
      ]);
    },
  }));
}

const stories: readonly Fixture[] = [
  toastStory('ToastInfoAnnouncement', 'info'),
  toastStory('ToastErrorAnnouncement', 'error'),
  toastStory('ToastInfoAnnouncementTopLayer', 'info', true),
  toastStory('ToastErrorAnnouncementTopLayer', 'error', true),
  fieldStory('FieldStatusErrorAttached', 'error', 'attached', 'This field is required', 'Enter a valid email address'),
  fieldStory('FieldStatusWarningDetached', 'warning', 'detached', 'Check this value', 'This value may be visible to others'),
  fieldStory('FieldStatusSuccessDetached', 'success', 'detached', 'Looks good', 'Changes saved'),
  spinnerStory('SpinnerDefaultLabelMounted', false),
  spinnerStory('SpinnerVisibleLabelMounted', true),
  progressStory('ProgressLoadingToComplete', 'progress-loading-to-complete'),
  progressStory('ProgressCustomRange', 'progress-custom-range', {initial: 1, progressValue: 3, completionValue: 5, max: 5}),
  progressStory('ProgressMarkFocusedUpdate', 'progress-mark-focused-update', {initial: 20, withMark: true}),
];

export default stories;
