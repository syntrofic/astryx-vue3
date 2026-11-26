// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 `src/gestures/useGestureRecognizer.ts`
// （166 行）的 Vue 等价物：React ref/useState/useEffect → Vue Ref + watch +
// onScopeDispose。

/**
 * @file useGestureRecognizer.ts
 * @input An element (or getter), a recognizer factory and a gesture listener
 * @output Exports useGestureRecognizer
 * @position Vue face of composables/gestures
 *
 * The recognizer is created once and keeps its identity for the life of the
 * component, so relationships set up at creation (`requireToFail`,
 * `recognizeSimultaneouslyWith`) hold. The listener runs inside the input
 * event and writes to the DOM itself, so a gesture costs no Vue re-render. The
 * recognizer attaches as soon as the element ref is assigned during the
 * mount patch (Vue's closest equivalent of React's layout Effect, so its
 * `touch-action` is in place before the browser can see a finger) and
 * re-attaches when the element changes. After unmount the listener never
 * calls the consumer back.
 *
 * SYNC: When modified, update the gestures README and tests.
 */

import {onScopeDispose, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {getGestureHost} from './useGestureHost';
import type {GestureRecognizer} from './GestureRecognizer';
import {
  isSyncingGestures,
  syncingGestures,
  useIsUnmountedRef,
} from './gestureSync';
import {internals} from './recognizerInternals';

export interface UseGestureRecognizerOptions {
  /**
   * Live toggle; turning it off mid-gesture cancels the gesture. That cancel
   * does not call the listener: it comes from the code that turned the
   * recognizer off. A recognizer that required this one to fail resolves just
   * after and reports as usual.
   * @default true
   */
  isEnabled?: MaybeRefOrGetter<boolean>;
  /** Let the host set touch-action (and long-press callout) styles. @default true */
  manageStyle?: boolean;
  /**
   * Accepted and ignored: every attachment reads each event's pointer
   * (`spec:AST-094` FR43). Kept so callers written before FR43 compile.
   * @deprecated
   */
  perEventPointer?: boolean;
  /**
   * The element is an action group, sibling actions a held pointer slides
   * across (`family:action-groups` FR5): the host serves it where the
   * primary pointer is fine too (`AttachOptions.actionGroup`).
   * @default false
   */
  actionGroup?: boolean;
}

/**
 * Runs `body` with the recognizer's arena leaving what it unblocks to the
 * next pass, outside the watcher (GestureArena.deferResolution). A recognizer
 * that has met no touch has no arena, and nothing waits on it.
 */
function deferringResolution(
  recognizer: GestureRecognizer,
  body: () => void,
): void {
  const {arena} = internals(recognizer);
  if (arena == null) {
    body();
    return;
  }
  arena.deferResolution(body);
}

/**
 * Attach a recognizer to the element behind `element`.
 *
 * @example
 * ```
 * const pan = useGestureRecognizer(
 *   () => ref.value,
 *   () => new PanGestureRecognizer({direction: 'vertical'}),
 *   recognizer => {
 *     ref.value.style.transform = `translateY(${recognizer.translation().y}px)`;
 *   },
 * );
 * ```
 */
export function useGestureRecognizer<R extends GestureRecognizer>(
  element: MaybeRefOrGetter<Element | null | undefined>,
  create: () => R,
  onGesture?: (recognizer: R) => void,
  options: UseGestureRecognizerOptions = {},
): R {
  const recognizer = create();
  const isUnmountedRef = useIsUnmountedRef();
  const detachListener = recognizer.addListener(current => {
    if (!isUnmountedRef.current && !isSyncingGestures()) {
      onGesture?.(current);
    }
  });
  let detachAttachment: (() => void) | null = null;
  const manageStyle = options.manageStyle ?? true;

  // Syncs the recognizer's `isEnabled` with the option. Disabling cancels a
  // gesture in flight before its attachment goes.
  watch(
    () => toValue(options.isEnabled) ?? true,
    enabled => {
      syncingGestures(() => {
        deferringResolution(recognizer, () => {
          recognizer.setEnabled(enabled);
        });
      });
      if (!enabled) {
        detach();
      } else {
        attach();
      }
    },
    {immediate: true, flush: 'sync'},
  );

  function detach(): void {
    const current = detachAttachment;
    detachAttachment = null;
    if (current != null) {
      syncingGestures(() => deferringResolution(recognizer, current));
    }
  }

  function attach(): void {
    const target = toValue(element);
    if (target == null || detachAttachment != null) {
      return;
    }
    if ((toValue(options.isEnabled) ?? true) === false) {
      return;
    }
    detachAttachment = getGestureHost(target.ownerDocument).attach(
      target,
      recognizer,
      {
        manageStyle,
        // `perEventPointer` 与 `actionGroup`：官方在 AttachOptions 上接受；
        // 本版宿主不消费（上游 0.7.17 中 registration.actionGroup 只写不读）。
        perEventPointer: options.perEventPointer,
        actionGroup: options.actionGroup,
      },
    );
  }

  // Syncs the document's gesture host with the element behind `element`. A
  // replaced node is released and the new one attached; detaching cancels a
  // gesture in progress, silently (the arena defers its resolution).
  watch(
    () => toValue(element),
    (target, previous) => {
      if (previous != null) {
        detach();
      }
      if (target != null) {
        attach();
      }
    },
    {immediate: true, flush: 'sync'},
  );

  onScopeDispose(() => {
    detach();
    detachListener();
  });

  return recognizer;
}
