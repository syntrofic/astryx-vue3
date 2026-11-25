// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, type InjectionKey} from 'vue';
import type {NavigationStackApi} from './types';

export const navigationStackKey: InjectionKey<NavigationStackApi> = Symbol('astryx.NavigationStack');
export function useNavigationStack<T = unknown>(): NavigationStackApi<T> {
  const api = inject(navigationStackKey);
  if (!api) throw new Error('useNavigationStack must be used inside a NavigationStack');
  return api as NavigationStackApi<T>;
}
