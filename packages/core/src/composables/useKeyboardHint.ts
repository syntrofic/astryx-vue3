// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  computed,
  h,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type VNode,
} from 'vue';
import Kbd from '../components/Kbd/Kbd.vue';
import Layer from '../components/Layer/Layer.vue';
import english from '../i18n/generated-english/hooks/useKeyboardHint.generated';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../i18n/useComponentTranslator';
import {isElement, isHTMLElement, isNode} from './nodeType';

import './keyboardHint.css';

registerEnglishFallback(english);

export type KeyboardHintOrientation = 'horizontal' | 'vertical' | 'both';

export interface UseKeyboardHintOptions {
  orientation?: KeyboardHintOrientation;
  dismissAfterMs?: number;
  isEnabled?: boolean;
}

export interface UseKeyboardHintReturn {
  hintElement: ComputedRef<VNode>;
  onFocus: (event: FocusEvent) => void;
  onBlur: (event: FocusEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

const KEYS: Record<KeyboardHintOrientation, string[]> = {
  horizontal: ['left', 'right'],
  vertical: ['up', 'down'],
  both: ['left', 'right', 'up', 'down'],
};
const ARROWS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

export function useKeyboardHint(
  options: MaybeRefOrGetter<UseKeyboardHintOptions> = {},
): UseKeyboardHintReturn {
  const t = useComponentTranslator();
  const anchor = shallowRef<HTMLElement | null>(null);
  let dismissed = false;
  const presented = shallowRef(false);
  const nativePopover = shallowRef(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function clearTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  function hide() {
    clearTimer();
    presented.value = false;
    anchor.value = null;
  }

  function dismiss() {
    dismissed = true;
    hide();
  }

  watch(
    () => toValue(options).isEnabled,
    (enabled) => {
      if (enabled === false) hide();
    },
  );

  onScopeDispose(hide);

  const hintElement = computed(() =>
    h(
      Layer,
      {
        open: anchor.value != null,
        anchor: anchor.value,
        placement: 'below',
        alignment: 'start',
        offset: 'var(--spacing-2)',
        className: 'astryx-keyboard-hint',
        // Native popovers become opaque only when :popover-open matches.
        'data-open':
          presented.value && !nativePopover.value ? 'true' : undefined,
        style: {animationName: 'none'},
        dismissOnOutsidePress: false,
        returnFocus: false,
        getFocusTrigger: () => anchor.value,
        onPresented: (element: HTMLElement) => {
          nativePopover.value = typeof element.showPopover === 'function';
          presented.value = anchor.value != null;
        },
        'onUpdate:open': (open: boolean) => {
          if (!open) dismiss();
        },
      },
      {
        default: () =>
          h('span', {'aria-hidden': 'true'}, [
            h(
              'span',
              {class: 'astryx-keyboard-hint__keys'},
              KEYS[toValue(options).orientation ?? 'horizontal'].map((key) =>
                h(Kbd, {key, keys: key}),
              ),
            ),
            h(
              'span',
              {class: 'astryx-keyboard-hint__label'},
              t('@astryx.keyboardHint.toNavigate'),
            ),
          ]),
      },
    ),
  );

  return {
    hintElement,
    onFocus(event) {
      if (dismissed || toValue(options).isEnabled === false) return;
      const container = event.currentTarget;
      const target = event.target;
      if (
        !isElement(container) ||
        !isHTMLElement(target) ||
        !container.contains(target) ||
        !target.matches(':focus-visible')
      )
        return;
      if (
        isNode(event.relatedTarget) &&
        container.contains(event.relatedTarget)
      )
        return;
      anchor.value = target;
      clearTimer();
      const {dismissAfterMs} = toValue(options);
      if (dismissAfterMs != null) timer = setTimeout(dismiss, dismissAfterMs);
    },
    onBlur(event) {
      if (!anchor.value) return;
      const container = event.currentTarget;
      const next = event.relatedTarget;
      if (isElement(container) && isNode(next) && container.contains(next)) {
        if (isHTMLElement(next)) anchor.value = next;
        return;
      }
      if (presented.value) dismiss();
      else hide();
    },
    onKeyDown(event) {
      if (presented.value && ARROWS.has(event.key)) dismiss();
    },
  };
}
