// Copyright (c) Meta Platforms, Inc. and affiliates.

import {toValue, type MaybeRef} from 'vue';
import {createSharedContext} from '../utils/sharedContext';
import type {InteractiveRole} from './useInteractiveRole';

const context = createSharedContext<MaybeRef<InteractiveRole | null>>('InteractiveRoleContext', 1, null);

/** The shared injection key for parents that make a child interactive. */
export const InteractiveRoleContext = context.key;

/** Read the current role override, if a parent provided one. */
export function useInteractiveRoleContext(): InteractiveRole | null {
  return toValue(context.inject());
}
