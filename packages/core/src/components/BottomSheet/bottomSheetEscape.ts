// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {InjectionKey, MaybeRefOrGetter} from 'vue';

/** Controls Escape dismissal separately from scrim taps and swipe dismissal. */
export const BottomSheetEscapeContext: InjectionKey<MaybeRefOrGetter<boolean>> =
  Symbol('BottomSheetEscapeContext');
