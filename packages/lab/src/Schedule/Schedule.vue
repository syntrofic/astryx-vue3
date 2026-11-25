<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, onMounted, provide, shallowRef, useTemplateRef, watch} from 'vue';
import {plainDateFromInstant, themeProps, toStyle, useLocale} from '@syntrofic/core';
import {useAnnounce} from '@syntrofic/core/composables';
import {ScheduleContext, TimeGridScrollMemoryContext} from './context';
import {eventOverlapsRange, getBrowserTimezoneID, sortEvents} from './dateMath';
import {getRangeEvents} from './eventLoader';
import {defaultSchedulePlugins} from './plugins';
import {createZonedDateTime} from './zonedDateTime';
import type {ScheduleProps} from './Schedule.types';
import type {ZonedDateTimeRange} from './types';
import './schedule.css';

const props = withDefaults(defineProps<ScheduleProps>(), {headingLevel: 3});
const mountTime = Date.now();
const locale = useLocale();
const timezone = computed(() => props.timezoneID ?? getBrowserTimezoneID());
const dateTime = computed(() => createZonedDateTime(props.date, timezone.value));
const focus = computed(() => createZonedDateTime(props.focusDate ?? mountTime, timezone.value));
const range = computed(() => {
  const [start, end] = props.view.getDateRange(dateTime.value);
  return {
    start: start.instant, end: end.instant,
    startDate: plainDateFromInstant(start.instant, start.timezoneID),
    endDate: plainDateFromInstant(end.instant, end.timezoneID),
  };
});
const previous = computed(() => props.view.getPreviousDateRange(dateTime.value));
const next = computed(() => props.view.getNextDateRange(dateTime.value));
const asyncResult = shallowRef<ReturnType<typeof getRangeEvents>['current']>();
const isLoading = computed(() => asyncResult.value?.status === 'pending');
const announce = useAnnounce();
let announcedLoading = false;
const filtered = computed(() => {
  const result = asyncResult.value;
  const source = typeof props.events === 'function'
    ? result?.status === 'fulfilled' ? result.events : []
    : props.events;
  return sortEvents(source.filter(event => eventOverlapsRange(event, range.value, timezone.value)), timezone.value);
});

watch([() => props.events, () => range.value.start, () => range.value.end] as const, ([source, start, end], _previous, cleanup) => {
  if (typeof source !== 'function') {
    asyncResult.value = undefined;
    return;
  }
  const record = getRangeEvents(source, start, end);
  const result = record.current;
  asyncResult.value = result;
  if (result.status === 'pending') {
    let active = true;
    cleanup(() => {active = false;});
    void result.settled.then(() => {
      if (active) asyncResult.value = record.current;
    });
  }
}, {immediate: true});
function currentView() {
  const result = asyncResult.value;
  if (result?.status === 'rejected') throw result.error;
  return props.view.component;
}
function shift(nextRange: ZonedDateTimeRange) {
  props.onChangeDate?.(props.date + nextRange[0].instant - range.value.start);
}
provide(ScheduleContext, {
  get events() {return filtered.value;},
  get categories() {return props.categories ?? [];},
  get date() {return dateTime.value;},
  get focusDate() {return focus.value;},
  get timezoneID() {return timezone.value;},
  get locale() {return locale.value;},
  get range() {return range.value;},
  get isLoading() {return isLoading.value;},
  get view() {return props.view;},
  get plugins() {return props.plugins ?? defaultSchedulePlugins;},
  get headingLevel() {return props.headingLevel;},
  get previousDateLabel() {return previous.value.label;},
  get nextDateLabel() {return next.value.label;},
  onPreviousDate: () => shift(previous.value.range),
  onToday: () => props.onChangeDate?.(Date.now()),
  onNextDate: () => shift(next.value.range),
});
provide(TimeGridScrollMemoryContext, {key: null, offset: 0});
const el = useTemplateRef<HTMLDivElement>('el');

function syncLoadingAnnouncement() {
  const doc = el.value?.ownerDocument;
  if (!doc) return;
  const shouldAnnounce = isLoading.value && !announcedLoading;
  announcedLoading = isLoading.value;
  const insideLiveContainer = el.value?.parentElement?.closest('[role="log"], [role="status"], [role="alert"], [aria-live="polite"], [aria-live="assertive"]') != null;
  if (shouldAnnounce && doc.readyState === 'complete' && !insideLiveContainer) announce('Loading events', 'polite');
}
onMounted(syncLoadingAnnouncement);
watch(isLoading, syncLoadingAnnouncement, {flush: 'post'});
defineExpose({el});
</script>

<template>
  <div ref="el" v-bind="themeProps('schedule')" :class="className" :style="[toStyle(xstyle), style]">
    <component :is="currentView()" :options="view.options" />
  </div>
</template>
