// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, nextTick, onMounted, onScopeDispose, onUpdated, shallowRef, type VNodeChild} from 'vue';
import {Heading, Spinner, plainDateFormat, plainDateFromInstant, plainDateIsBefore, plainDateIsEqual, plainDateToInstant, usePopover, type CalendarSystem, type PlainDate} from '@syntrofic/core';
import {useScrollableArea} from '@syntrofic/core/ScrollableArea';
import {HStack} from '@syntrofic/core/Layout';
import {layerAnimations} from '@syntrofic/core/Layer';
import {getLocaleDirection} from '@syntrofic/core/i18n';
import {focusOutlineStyles} from '@syntrofic/core/utils';
import {calendarMonthLabelDay, calendarMonthOf, formatCalendarDateToParts, formatCalendarInstantRange} from '@syntrofic/core/internal/calendar-system';
import {useScheduleContext} from './context';
import {isAllDaySpan, isDayEvent} from './dateMath';
import type {CalendarEvent, ScheduleHeaderContent} from './types';

let timer: ReturnType<typeof setInterval> | undefined;
const now = shallowRef(0);
let subscribers = 0;
export function useCurrentTime() {
  let subscribed = false;
  onMounted(() => {
    subscribed = true;
    if (subscribers++ === 0) {
      now.value = Date.now();
      timer = setInterval(() => {now.value = Date.now();}, 60_000);
    }
  });
  onScopeDispose(() => {
    if (subscribed && --subscribers === 0) clearInterval(timer);
  });
  return now;
}
type ScheduleTitle = {label: string; content: () => VNodeChild[]};

export function frame(ctx: ReturnType<typeof useScheduleContext>, title: ScheduleTitle, content: VNodeChild, titleLabel = title.label) {
  let header: ScheduleHeaderContent = {
    startContent: null,
    centerContent: h('span', {class: 'astryx-schedule__title'}, [
      h(Heading, {level: 2}, title.content),
      h('span', {class: 'astryx-schedule__loading-spinner', 'aria-hidden': !ctx.isLoading}, [
        h(Spinner, {size: 'md', 'aria-hidden': true, ariaLabel: 'Loading events'}),
      ]),
    ]),
    endContent: null,
  };
  for (const plugin of ctx.plugins) {
    header = plugin.renderHeader?.(header.startContent, header.centerContent, header.endContent) ?? header;
  }
  return h('section', {class: 'astryx-schedule__frame', 'aria-label': titleLabel}, [
    h('div', {class: 'astryx-schedule__header'}, [
      h(HStack, {gap: 8, align: 'center', class: 'astryx-schedule__header-controls'}, () => header.startContent),
      h(HStack, {gap: 8, align: 'center', class: 'astryx-schedule__header-title'}, () => header.centerContent),
      h(HStack, {gap: 8, align: 'center', justify: 'end', class: 'astryx-schedule__header-status'}, () => header.endContent),
    ]),
    content,
  ]);
}
export function dateLabel(day: PlainDate, locale: string, calendar: CalendarSystem, options: Intl.DateTimeFormatOptions) {
  return plainDateFormat(day, {...options, calendar}, locale);
}
export function monthRangeTitle(start: PlainDate, end: PlainDate, locale: string, calendar: CalendarSystem): ScheduleTitle {
  const startMonth = calendarMonthOf(calendar, start);
  const endMonth = calendarMonthOf(calendar, end);
  const firstDay = calendarMonthLabelDay(startMonth);
  const lastDay = calendarMonthLabelDay(endMonth);
  const options = {month: 'long', year: 'numeric'} as const;
  const sameMonth = plainDateIsEqual(startMonth.start, endMonth.start);
  const sameYear = dateLabel(firstDay, locale, calendar, {year: 'numeric'}) ===
    dateLabel(lastDay, locale, calendar, {year: 'numeric'});
  const first = !sameMonth && sameYear
    ? [{type: 'month', value: dateLabel(firstDay, locale, calendar, {month: 'long'})}]
    : formatCalendarDateToParts(calendar, firstDay, options, locale);
  const parts = sameMonth ? first : [
    ...first, {type: 'literal', value: ' - '}, ...formatCalendarDateToParts(calendar, lastDay, options, locale),
  ];
  return {
    label: parts.map(part => part.value).join(''),
    content: () => parts.map((part, key) => part.type === 'month'
      ? h('span', {key, class: 'astryx-schedule__title-emphasis'}, part.value)
      : part.value),
  };
}
export function eventTime(event: CalendarEvent, ctx: ReturnType<typeof useScheduleContext>) {
  if (isDayEvent(event)) return 'All day';
  const formatter = new Intl.DateTimeFormat(ctx.locale, {hour: 'numeric', minute: '2-digit', timeZone: ctx.timezoneID});
  return `${formatter.format(new Date(event.start))} - ${formatter.format(new Date(event.end))}`;
}
export function isolatedTime(time: string, locale: string) {
  return h('bdi', {dir: getLocaleDirection(locale)}, time);
}
type ViewContext = ReturnType<typeof useScheduleContext>;

function stableRangeLabel(label: string) {
  // ICU versions in Node and Chromium differ in the spacing around this
  // separator. Normalize it before rendering labels that Vue will hydrate.
  return label.replace(/[ \u2009\u202f]+–[ \u2009\u202f]+/gu, ' – ');
}

export function categoryName(event: CalendarEvent) {
  return event.category ?? 'Event';
}

export function weekDateRange(first: PlainDate, last: PlainDate, ctx: ViewContext, calendar: CalendarSystem) {
  return stableRangeLabel(formatCalendarInstantRange(calendar,
    new Date(plainDateToInstant(first, ctx.timezoneID, 12)),
    new Date(plainDateToInstant(last, ctx.timezoneID, 12)),
    {month: 'long', day: 'numeric', year: 'numeric'}, ctx.locale, ctx.timezoneID));
}

export function spokenEventTime(event: CalendarEvent, ctx: ViewContext, calendar?: CalendarSystem) {
  if (isDayEvent(event)) return 'all day';
  if (calendar && isAllDaySpan(event)) {
    return stableRangeLabel(formatCalendarInstantRange(calendar, new Date(event.start), new Date(event.end),
      {month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit'}, ctx.locale, ctx.timezoneID));
  }
  return eventTime(event, ctx);
}
export function isPast(event: CalendarEvent, time: number, zone: string) {
  return time > 0 && (isDayEvent(event)
    ? plainDateIsBefore(event.end, plainDateFromInstant(time, zone))
    : event.end <= time);
}

const SchedulePopoverBody = defineComponent({
  props: {label: {type: String, required: true}},
  setup(props, {slots}) {
    const keyboardAccess = computed(() => ({owner: 'viewport' as const, label: props.label}));
    const {viewportRef, contentRef, getViewportProps, getContentProps} =
      useScrollableArea({axis: 'block', keyboardAccess});
    return () => h('div', {
      ...getViewportProps({class: 'astryx-schedule__popover-body'}),
      ref: viewportRef,
    }, [h('div', {...getContentProps(), ref: contentRef}, slots.default?.())]);
  },
});

const POPOVER_FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useEventPopover(getPaintedBlockContainer?: () => HTMLElement | null) {
  const active = shallowRef<string>();
  const source = shallowRef<string>();
  let trigger: HTMLElement | null = null;
  let fallbackFocus: (() => HTMLElement | null | undefined) | undefined;
  let canKeepContent: (() => boolean) | undefined;
  let focusFrame: {view: Window; id: number} | undefined;
  let disposed = false;
  const render = shallowRef<(() => VNodeChild)>();
  const label = shallowRef<() => string>(() => 'Schedule events');
  const bodySuffix = shallowRef<'details' | 'events'>('details');
  const popover = usePopover(() => ({
    dialogLabel: label.value(),
    padding: 3,
    surfaceTarget: 'popover',
    xstyle: layerAnimations.below,
  }));
  function cancelFocusFrame() {
    if (focusFrame) {
      focusFrame.view.cancelAnimationFrame(focusFrame.id);
      focusFrame = undefined;
    }
  }
  onScopeDispose(() => {
    disposed = true;
    cancelFocusFrame();
  });

  function show(event: MouseEvent, key: string, title: string | (() => string), content: () => VNodeChild,
    fallback?: () => HTMLElement | null | undefined, canKeep?: () => boolean,
    section: 'details' | 'events' = 'details') {
    cancelFocusFrame();
    if (popover.isOpen && active.value === key) {
      popover.hide();
      return;
    }
    const button = event.currentTarget as HTMLElement;
    const fromContent = popover.contentRef.value?.contains(button) === true;
    if (fromContent && !popover.isOpen) return;
    if (!fromContent) {
      trigger = button;
      source.value = key;
      fallbackFocus = fallback;
      popover.triggerRef(button);
    }
    active.value = key;
    label.value = typeof title === 'string' ? () => title : title;
    bodySuffix.value = section;
    render.value = content;
    canKeepContent = canKeep;
    if (!fromContent) popover.show();
    if (fromContent) {
      void nextTick(() => {
        if (disposed || !popover.isOpen || active.value !== key) return;
        const surface = popover.contentRef.value;
        const view = surface?.ownerDocument.defaultView;
        if (!surface || !view) return;
        cancelFocusFrame();
        const focusContent = () => {
          focusFrame = undefined;
          if (!popover.isOpen || active.value !== key) return;
          const target = Array.from(surface.querySelectorAll<HTMLElement>(POPOVER_FOCUSABLE))
            .find(element => !element.closest('[data-astryx-popover-fallback-close]'));
          (target ?? surface).focus();
        };
        if (typeof view.requestAnimationFrame === 'function') {
          focusFrame = {view, id: view.requestAnimationFrame(focusContent)};
        } else focusContent();
      });
    }
  }
  function reopenSourceOnPointerDown(key: string) {
    if (popover.isOpen && source.value === key && active.value !== key) popover.hide();
  }
  onUpdated(() => {
    if (!popover.isOpen) return;
    if (canKeepContent?.() ?? true) {
      if (trigger?.isConnected) return;
      // A keyed block can move between the timed and all-day parts of the grid.
      // Keep the current details when the same event/day block still paints.
      const container = getPaintedBlockContainer?.();
      if (container && source.value === active.value) {
        const replacement = Array.from(container.querySelectorAll<HTMLElement>('[data-schedule-event-block]'))
          .find(block => block.dataset.scheduleEventBlock === active.value);
        if (replacement) {
          trigger = replacement;
          popover.triggerRef(replacement);
          return;
        }
      }
    }
    const doc = trigger?.ownerDocument;
    const hadFocus = doc && (doc.activeElement == null || doc.activeElement === doc.body ||
      popover.contentRef.value?.contains(doc.activeElement));
    popover.hide();
    if (hadFocus) {
      const fallback = fallbackFocus;
      void nextTick(() => fallback?.()?.focus());
    }
  });
  return {
    id: popover.id,
    show,
    reopenSourceOnPointerDown,
    isOpen: (key: string) => popover.isOpen && (active.value === key || source.value === key),
    view: () => popover.render(() => {
      const content = render.value?.();
      return content == null ? null : h(SchedulePopoverBody,
        {label: `${label.value()} ${bodySuffix.value}`}, {default: () => content});
    }, {placement: 'below', alignment: 'start', offset: 'var(--spacing-1)'}),
  };
}
export type EventPopover = ReturnType<typeof useEventPopover>;
export function eventChip(event: CalendarEvent, ctx: ReturnType<typeof useScheduleContext>, now: number, options: {
  key: string; class?: string; style?: Record<string, string | number>;
  popover?: EventPopover; renderPopover?: (event: CalendarEvent) => VNodeChild; time?: boolean;
  fallbackFocus?: () => HTMLElement | null | undefined;
  retainsEvent?: (event: CalendarEvent) => boolean;
  dayLabel?: string;
  calendar?: CalendarSystem;
  monthChip?: boolean;
  allDaySpan?: boolean;
  hidden?: boolean;
  agenda?: boolean;
}) {
  const content = options.renderPopover?.(event);
  const category = ctx.categories.find(item => item.label === event.category) ?? {label: event.category, color: 'blue'};
  const activation = content != null && options.popover != null;
  const currentEvent = () => ctx.events.find(candidate => candidate.id === event.id &&
    (options.retainsEvent?.(candidate) ?? true));
  const label = [event.title, spokenEventTime(event, ctx, options.calendar), categoryName(event), options.dayLabel].filter(Boolean).join(', ');
  const visibleTime = options.allDaySpan && !isDayEvent(event) ? eventTime(event, ctx)
    : options.monthChip && !isDayEvent(event)
    ? new Intl.DateTimeFormat(ctx.locale, {hour: 'numeric', minute: '2-digit', timeZone: ctx.timezoneID}).format(event.start)
    : null;
  const paint = {
    'data-category': category.color,
    'data-past': isPast(event, now, ctx.timezoneID) || undefined,
  };
  const trigger = activation ? {
    'data-schedule-event-block': options.key,
    type: 'button',
    'aria-label': label,
    'aria-haspopup': 'dialog',
    'aria-expanded': options.popover?.isOpen(options.key),
    'aria-controls': options.popover?.id,
    onClick: (click: MouseEvent) => options.popover?.show(
      click, options.key, () => currentEvent()?.title ?? event.title,
      () => {
        const latest = currentEvent();
        return latest == null ? null : options.renderPopover?.(latest);
      },
      options.fallbackFocus, () => {
        const latest = currentEvent();
        return latest != null && options.renderPopover?.(latest) != null;
      },
    ),
  } : undefined;
  if (options.monthChip || options.allDaySpan) {
    const staticLabel = options.monthChip && !activation && !options.hidden;
    const pill = h('span', {class: 'astryx-schedule__event', ...paint}, [
      h('span', {class: options.monthChip ? 'astryx-schedule__month-chip-line' : 'astryx-schedule__span-chip-line'}, [
        h('span', {class: 'astryx-schedule__event-name'}, event.title),
        visibleTime ? h('span', {class: 'astryx-schedule__event-time'}, [isolatedTime(visibleTime, ctx.locale)]) : null,
      ]),
    ]);
    return h(activation ? 'button' : 'div', {
      key: options.key, class: [options.class, activation && focusOutlineStyles.focusVisible], style: options.style,
      'data-schedule-event': event.id,
      'data-schedule-month-chip': options.monthChip ? '' : undefined,
      'aria-hidden': !activation && options.hidden ? true : undefined,
      'aria-label': options.allDaySpan && !options.hidden ? label : undefined,
      ...trigger,
    }, staticLabel ? [
      h('span', {class: 'astryx-schedule__sr-only'}, label),
      h('span', {'aria-hidden': true}, [pill]),
    ] : [pill]);
  }
  return h(activation ? 'button' : 'div', {
    key: options.key, class: ['astryx-schedule__event', options.class, activation && focusOutlineStyles.focusVisible], style: options.style,
    'data-schedule-event': event.id,
    ...paint,
    'aria-hidden': !activation && options.hidden ? true : undefined,
    'aria-label': options.calendar && !options.hidden ? label : undefined,
    ...trigger,
  }, [
    options.agenda ? h('span', {class: 'astryx-schedule__agenda-dot', 'aria-hidden': true}) : null,
    options.agenda ? h('span', {class: 'astryx-schedule__event-time'}, [
      isolatedTime(eventTime(event, ctx), ctx.locale),
    ]) : null,
    h('span', {class: 'astryx-schedule__event-name'}, event.title),
    options.time && !options.agenda ? h('span', {class: 'astryx-schedule__event-time'}, [
      isolatedTime(eventTime(event, ctx), ctx.locale),
    ]) : null,
  ]);
}
