// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type PropType, type VNodeChild} from 'vue';
import {Text} from '@syntrofic/core/Text';
import type {ToastOptions} from '@syntrofic/core/Toast';
import type {Fixture} from './storyCatalog';
import {button, stack, story, supporting, useManagedToast, viewport} from './toastStoryHelpers';

type ReplayToast = ToastOptions & {key: string};

const Replay = defineComponent({
  props: {
    items: {type: Array as PropType<readonly ReplayToast[]>, required: true},
    label: {type: String, default: 'Show toast'},
  },
  setup(props) {
    const {toast, reset} = useManagedToast();
    function replay() {
      reset();
      for (const {key, ...options} of props.items) toast({uniqueID: key, ...options});
    }
    return () => h('div', {style: {display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)'}}, [
      button(props.label, replay), button('Reset', reset, 'secondary'),
    ]);
  },
});

function mobile(title: string, description: string, content: VNodeChild, rtl = false) {
  return h('div', {dir: rtl ? 'rtl' : undefined, style: {
    position: 'relative', boxSizing: 'border-box', inlineSize: '360px', maxInlineSize: '100%',
    minBlockSize: '640px', overflow: 'hidden', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-container)', backgroundColor: 'var(--color-background-body)',
    boxShadow: 'var(--shadow-low)', transform: 'translateZ(0)',
  }}, [
    h('div', {style: {
      padding: 'var(--spacing-4)', backgroundColor: 'var(--color-background-surface)',
      borderBlockEnd: '1px solid var(--color-border)',
    }}, [h(Text, {type: 'label'}, {default: () => title}), supporting(description)]),
    h('div', {style: {
      display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)', padding: 'var(--spacing-4)',
    }}, [content]),
  ]);
}

function card(description: string, items: readonly ReplayToast[], label?: string) {
  return h('div', {style: {
    display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)', padding: 'var(--spacing-3)',
    border: '1px solid var(--color-border)', borderRadius: 'var(--radius-container)',
    backgroundColor: 'var(--color-background-surface)',
  }}, [supporting(description), h(Replay, {items, label})]);
}

export const mobileStories: readonly Fixture[] = [
  story('MobileRtlSafeAreaPlacement', () => () => mobile(
    'إعدادات الفريق',
    'bottomStart follows the document direction; safe-area insets are device behavior and are not pixel-emulated here.',
    viewport(() => card(
      'The toast uses a logical start placement. On an RTL page, start is the right edge; device safe-area padding is handled by the viewport styles.',
      [{key: 'mobile-rtl-safe-area', body: 'تم حفظ إعدادات الفريق'}], 'إظهار التنبيه',
    ), {position: 'bottomStart', isTopLayer: false, maxVisible: 2}),
    true,
  ), 'Mobile situations / RTL logical placement'),
  story('MobileSwipeToDismiss', () => () => mobile(
    'Swipe dismissal',
    'Swipe is an enhancement only; the surface fades as it approaches the edge, and the visible close button remains the simple alternative.',
    viewport(() => card(
      'Use touch or pen input, or browser touch emulation, to swipe the toast toward its configured block edge: up for top placement, down for bottom placement. This matches the direction each Toast enters and exits, keeping one spatial model for the whole interaction. The gesture claims the touch only after dominant travel matches the dismiss edge, so opposite-direction and horizontal page scrolling remain available. Pen is supported as direct-contact input; mouse dragging is ignored to avoid conflicting with desktop text selection, where the close button remains available.',
      [{key: 'mobile-swipe-dismiss', body: 'Swipe or close me', isAutoHide: false}],
    ), {position: 'topEnd', isTopLayer: false, maxVisible: 2}),
  ), 'Mobile situations / Swipe to dismiss'),
  story('MobileMotionEdgeAwareEntrance', () => () => mobile(
    'Motion replay',
    'Replay top and bottom stacks to compare the 8px edge-directed slide, fade, and tighter stack spacing.',
    stack(() => [
      viewport(() => card(
        'Top placement travels 8px down from the top edge; exits return upward. Existing toasts make room through the wrapper grid-row transition.',
        ['first', 'second', 'third'].map((name, index) =>
          ({key: 'motion-top-' + (index + 1), body: 'Top ' + name, isAutoHide: false})),
        'Replay top stack',
      ), {position: 'topEnd', isTopLayer: false, maxVisible: 3}),
      viewport(() => card(
        'Bottom placement travels 8px up from the bottom edge and returns downward on exit, with the same transform/opacity contract and tighter stack spacing.',
        ['first', 'second', 'third'].map((name, index) =>
          ({key: 'motion-bottom-' + (index + 1), body: 'Bottom ' + name, isAutoHide: false})),
        'Replay bottom stack',
      ), {position: 'bottomEnd', isTopLayer: false, maxVisible: 3}),
    ], 3),
  ), 'Mobile situations / Motion edge-aware entrance'),
  story('NestedViewportLandmark', () => () => mobile(
    'Nested providers',
    'Only the viewport that receives a toast becomes a Notifications landmark.',
    viewport(() => viewport(() => card(
      'Show a toast, then inspect the accessibility tree: the empty outer viewport remains unnamed and only the inner viewport is a region.',
      [{key: 'nested-viewport-landmark', body: 'Notification settings saved', isAutoHide: false}],
    ), {isTopLayer: false}), {isTopLayer: false}),
  ), 'Accessibility / Nested viewport landmark'),
];
