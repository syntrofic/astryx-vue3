// Copyright (c) Meta Platforms, Inc. and affiliates.

import {onBeforeUpdate, shallowRef, watch, type Ref} from 'vue';
import type {ISODateString, PlainDate} from '../i18n/dateTypes';
import {plainDateToday, plainDateToISO} from '../i18n/plainDate';
import {useIsHydrating} from './useIsHydrating';

/** Read the browser's local date after hydration and refresh it on render. */
export function useToday(): Ref<PlainDate | null> {
  const hydrating = useIsHydrating();
  const today = shallowRef<PlainDate | null>(null);
  let previous: ISODateString | undefined;

  function refresh(): void {
    if (hydrating.value) return;
    const date = plainDateToday();
    const iso = plainDateToISO(date);
    if (previous === iso) return;
    previous = iso;
    today.value = date;
  }

  watch(hydrating, refresh, {flush: 'sync'});
  onBeforeUpdate(refresh);
  return today;
}
