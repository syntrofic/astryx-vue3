// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onScopeDispose, toValue, watch, type MaybeRefOrGetter} from 'vue';
import {createAttachableAnimator, type AnimatorHandle} from './createAnimator';

/** Create a stable animator that follows the element for the scope's lifetime. */
export function useAnimator(
  element: MaybeRefOrGetter<HTMLElement | null | undefined>,
): AnimatorHandle {
  const {animator, attach} = createAttachableAnimator();
  const {destroy, ...handle} = animator;
  watch(() => toValue(element), target => attach(target ?? null), {immediate: true, flush: 'post'});
  onScopeDispose(destroy);
  return handle;
}
