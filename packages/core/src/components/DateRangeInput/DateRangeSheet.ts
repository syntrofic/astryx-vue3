// Copyright (c) Meta Platforms, Inc. and affiliates.
// The two surfaces are independent loads. Cache a successful module only;
// failed preloads can be retried by the very next intent or activation.
import {warnOnce} from '../../composables/devWarning';

function loader<T>(load: () => Promise<T>, key: string, failure: string) {
  let value: T | undefined;
  let pending: Promise<T | undefined> | undefined;
  return {
    loaded: () => value,
    load() {
      pending ??= load().then(module => {
        value = module;
        return module;
      }, () => {
        pending = undefined;
        warnOnce('date-range-input:' + key + '-load-failed', 'DateRangeInput', failure);
        return undefined;
      });
      return pending;
    },
  };
}

export const sheetLoader = loader(
  () => import('./DateRangeSheetFrame.vue').then(module => module.default),
  'sheet', 'The date range sheet could not load. The next open tries again.',
);
export const calendarLoader = loader(
  () => import('./DateRangeCalendar.vue').then(module => module.default),
  'calendar', "The calendar could not load. Reload the page if it doesn't come back.",
);
