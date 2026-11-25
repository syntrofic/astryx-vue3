// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, inject, shallowRef, watch, type PropType, type VNodeChild} from 'vue';
import {
  Heading, plainDateAddDays, plainDateAddMonths, plainDateFromInstant, plainDateIsAfter, plainDateIsEqual,
  plainDateMax, plainDateMin,
  plainDateSetFirstOfMonth, plainDateToISO, plainDateToInstant, useCalendarSystem, useDirection,
} from '@syntrofic/core';
import {useScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Text} from '@syntrofic/core/Text';
import {focusOutlineStyles} from '@syntrofic/core/utils';
import {TimeGridScrollMemoryContext, useScheduleContext} from './context';
import {enumerateDates, eventOccursOnDate, isAllDaySpan, isDayEvent} from './dateMath';
import {getEventDateSpan, layoutMonthEvents, type MonthChipPlacement} from './monthLayout';
import {eventOverlapsHour, getAllDayEventSegments, getCurrentTimeTop, getMinutesSinceStartOfDay, getTimedEventLayouts} from './timeGridDateLayout';
import type {CalendarEvent, CalendarInstantEvent, PlainDate, ScheduleTimeGridViewOptions} from './types';
import type {ScheduleListViewOptions, ScheduleMonthlyViewOptions, ScheduleWeeklyViewOptions} from './viewOptions';
import {categoryName, dateLabel, eventChip, frame, isolatedTime, monthRangeTitle, spokenEventTime, useCurrentTime, useEventPopover, weekDateRange} from './viewShared';

const dayLabel = {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'} as const;
const agendaCurrentTimeKey = Symbol('schedule-agenda-current-time');

export const ScheduleMonthlyView = defineComponent({
  props: {options: {type: Object as PropType<ScheduleMonthlyViewOptions>, required: true}},
  setup(props) {
    const ctx = useScheduleContext();
    const calendar = useCalendarSystem(undefined, 'Schedule');
    const now = useCurrentTime();
    const pop = useEventPopover();
    const table = shallowRef<HTMLElement | null>(null);
    const monthDays = computed(() => enumerateDates(ctx.range.startDate, ctx.range.endDate));
    const eventsByDay = computed(() => {
      const days = monthDays.value;
      const byDate = new Map<string, CalendarEvent[]>(days.map(day => [plainDateToISO(day), []]));
      const first = days[0];
      const last = days.at(-1);
      if (!first || !last) return byDate;
      for (const event of ctx.events) {
        const [start, end] = getEventDateSpan(event, ctx.timezoneID);
        const visibleEnd = plainDateMin(end, last);
        for (let day = plainDateMax(start, first); !plainDateIsAfter(day, visibleEnd); day = plainDateAddDays(day, 1)) {
          byDate.get(plainDateToISO(day))?.push(event);
        }
      }
      return byDate;
    });
    function dayFallback(day: PlainDate, preferMore = true) {
      const iso = plainDateToISO(day);
      const cell = table.value?.querySelector<HTMLElement>(`[data-schedule-day="${iso}"]`);
      return (preferMore ? cell?.querySelector<HTMLElement>('.astryx-schedule__more') : undefined) ?? cell;
    }
    return () => {
      const current = ctx.date.toPlainDate();
      const monthStart = plainDateSetFirstOfMonth(current);
      const monthEnd = plainDateAddDays(plainDateAddMonths(monthStart, 1), -1);
      const title = monthRangeTitle(monthStart, monthEnd, ctx.locale, calendar.value);
      const days = monthDays.value;
      const {chips, overflow} = layoutMonthEvents(ctx.events, days, ctx.timezoneID);
      const overflowCounts = new Map(overflow.map(day => [day.dayIndex, day.count]));
      const chipsByDay = days.map(() => [] as MonthChipPlacement[]);
      for (const chip of chips) {
        for (let col = chip.columnStart; col <= chip.columnEnd; col += 1) {
          chipsByDay[chip.week * 7 + col]?.push(chip);
        }
      }
      for (const dayChips of chipsByDay) dayChips.sort((a, b) => a.level - b.level);
      const hasPopover = props.options.renderPopover != null;
      const focus = ctx.focusDate.toPlainDate();
      function eventDays(event: CalendarEvent) {
        const [first, last] = getEventDateSpan(event, ctx.timezoneID);
        return plainDateIsEqual(first, last) ? dateLabel(first, ctx.locale, calendar.value, dayLabel)
          : weekDateRange(first, last, ctx, calendar.value);
      }
      function more(day: PlainDate, count: number) {
        const key = plainDateToISO(day);
        const name = () => dateLabel(day, ctx.locale, calendar.value, dayLabel);
        return h('button', {
          type: 'button', class: ['astryx-schedule__more', focusOutlineStyles.focusVisible],
          'aria-haspopup': 'dialog', 'aria-expanded': pop.isOpen(key),
          'data-schedule-popover-trigger': key,
          'aria-label': `${count} more ${count === 1 ? 'event' : 'events'}, ${name()}`, 'aria-controls': pop.id,
          onPointerdownCapture: () => pop.reopenSourceOnPointerDown(key),
          onClick: (event: MouseEvent) => pop.show(event, key, name, () =>
            h('div', {class: 'astryx-schedule__month-day-events'}, [
              h(Text, {type: 'supporting', weight: 'bold', color: 'secondary'}, name),
              h('ul', {class: 'astryx-schedule__month-day-list', role: 'list'}, (eventsByDay.value.get(key) ?? [])
                .map(item => h('li', {key: item.id}, [
                  eventChip(item, ctx, now.value, {
                    key: `row/${key}/${item.id}`, popover: pop, agenda: true, dayLabel: name(),
                    get renderPopover() { return props.options.renderPopover; },
                    retainsEvent: candidate => eventsByDay.value.get(key)?.some(item => item.id === candidate.id) === true,
                    fallbackFocus: () => dayFallback(day),
                  }),
                ]))),
            ]), () => dayFallback(day), undefined, 'events'),
        }, [h('bdi', `+${count} more`)]);
      }
      const weeks = Array.from({length: days.length / 7}, (_, week) => h('div', {
        key: week, role: 'row', class: 'astryx-schedule__month-week',
      }, [
        h('div', {role: 'rowheader', 'aria-colindex': 1, class: 'astryx-schedule__sr-only'},
          weekDateRange(days[week * 7]!, days[week * 7 + 6]!, ctx, calendar.value)),
        ...days.slice(week * 7, week * 7 + 7).map((day, col) => {
          const key = plainDateToISO(day);
          const count = overflowCounts.get(week * 7 + col);
          const dayEvents = eventsByDay.value.get(key) ?? [];
          return h('div', {
            key, role: 'cell', tabindex: -1, 'data-schedule-day': key,
            class: ['astryx-schedule__month-day', focusOutlineStyles.focusVisible],
            'aria-label': dateLabel(day, ctx.locale, calendar.value, dayLabel),
            'aria-colindex': col + 2,
            'aria-current': plainDateIsEqual(day, focus) ? 'date' : undefined,
            'data-focused': plainDateIsEqual(day, focus) || undefined,
            'data-outside': day.month !== current.month || undefined,
          }, [
            h('div', {class: 'astryx-schedule__date-pill'}, [
              h(Text, {type: 'supporting', color: 'inherit', weight: 'medium', hasTabularNumbers: true},
                () => dateLabel(day, ctx.locale, calendar.value, {day: 'numeric'})),
            ]),
            ...(chipsByDay[week * 7 + col] ?? []).map(chip => {
              const chipKey = `chip/${week}:${chip.columnStart}/${chip.event.id}`;
              if (chip.columnStart !== col) {
                const start = days[week * 7 + chip.columnStart];
                if (!hasPopover || !start) return null;
                const label = dateLabel(start, ctx.locale, calendar.value, dayLabel);
                return h('span', {key: chipKey, class: 'astryx-schedule__sr-only'},
                  `${chip.event.title}, ${spokenEventTime(chip.event, ctx)}, ${categoryName(chip.event)}, since ${label}`);
              }
              return eventChip(chip.event, ctx, now.value, {
                key: chipKey,
                class: 'astryx-schedule__month-chip',
                monthChip: true,
                hidden: !hasPopover,
                dayLabel: eventDays(chip.event),
                style: {
                  insetBlockStart: `${30 + chip.level * 29}px`,
                  inlineSize: `calc(${(chip.columnEnd - chip.columnStart + 1) * 100}% + ${chip.columnEnd - chip.columnStart} * var(--border-width) - 2 * var(--spacing-0-5)${col === 6 ? ' - var(--border-width)' : ''})`,
                },
                popover: pop, get renderPopover() { return props.options.renderPopover; },
                fallbackFocus: () => dayFallback(day, false),
              });
            }),
            !hasPopover && dayEvents.length
              ? h('ul', {class: 'astryx-schedule__sr-only'}, dayEvents.map(item =>
                h('li', {key: item.id}, `${item.title}, ${categoryName(item)}, ${spokenEventTime(item, ctx)}`))) : null,
            count ? more(day, count) : null,
          ]);
        }),
      ]));
      return frame(ctx, title, [
        h('div', {ref: table, class: 'astryx-schedule__month-scroll', role: 'table', 'aria-label': title.label, tabindex: 0}, [
          h('div', {class: 'astryx-schedule__month'}, [
            h('div', {class: 'astryx-schedule__weekday-row', role: 'row'}, [
              h('div', {role: 'columnheader', 'aria-colindex': 1, class: 'astryx-schedule__sr-only'}, 'Week'),
              ...days.slice(0, 7).map((day, index) => h('div', {
                key: plainDateToISO(day), role: 'columnheader', 'aria-colindex': index + 2,
                'aria-label': dateLabel(day, ctx.locale, calendar.value, {weekday: 'long'}),
              }, [h(Heading, {level: ctx.headingLevel, color: 'secondary', display: 'block'},
                () => dateLabel(day, ctx.locale, calendar.value, {weekday: 'short'}))])),
            ]),
            ...weeks,
          ]),
        ]),
        pop.view(),
      ]);
    };
  },
});

const TimeGrid = defineComponent({
  props: {options: {type: Object as PropType<ScheduleTimeGridViewOptions>, required: true}, single: Boolean},
  setup(props) {
    const ctx = useScheduleContext();
    const calendar = useCalendarSystem(undefined, 'Schedule');
    const direction = useDirection();
    const now = useCurrentTime();
    const scrollMemory = inject(TimeGridScrollMemoryContext, {key: null, offset: 0});
    const ranges = () => enumerateDates(ctx.range.startDate, ctx.range.endDate);
    const rangeTitles = () => {
      const first = ctx.range.startDate;
      const last = plainDateAddDays(ctx.range.endDate, -1);
      const title = monthRangeTitle(first, last, ctx.locale, calendar.value);
      return {title, label: props.single ? dateLabel(first, ctx.locale, calendar.value, dayLabel) : title.label};
    };
    const {viewportRef: viewport, contentRef, state: scrollState, getViewportProps, getContentProps} =
      useScrollableArea({
        axis: 'both',
        keyboardAccess: () => ({owner: 'viewport', label: `${rangeTitles().label} time grid`, role: 'region'}),
      });
    const pop = useEventPopover(() => contentRef.value);
    const minHour = () => Math.max(0, Math.min(23, Math.floor(props.options.minHour ?? 0)));
    const maxHour = () => Math.max(minHour() + 1, Math.min(24, Math.floor(props.options.maxHour ?? 24)));
    const getHourHeight = () => props.options.hourHeight ?? 100;
    const rangeKey = () => JSON.stringify([
      ctx.range.start, ctx.range.end, ctx.timezoneID, minHour(), maxHour(), getHourHeight(),
    ]);
    function rememberScroll(event: Event) {
      const element = viewport.value;
      if (element && event.currentTarget === element && scrollMemory.key === rangeKey()) {
        scrollMemory.offset = element.scrollTop;
      }
    }
    watch([viewport, rangeKey, () => scrollState.value.block.isScrollable, () => now.value !== 0],
      ([element, key, isBlockScrollable, hasClock]) => {
        if (!element || !isBlockScrollable || !hasClock) return;
        if (scrollMemory.key === key) {
          if (Math.abs(element.scrollTop - scrollMemory.offset) > 1) element.scrollTop = scrollMemory.offset;
          return;
        }
        const today = plainDateFromInstant(now.value, ctx.timezoneID);
        const elapsed = getMinutesSinceStartOfDay(now.value, ctx.timezoneID) / 60 - minHour() - 1;
        element.scrollTop = ranges().some(day => plainDateIsEqual(day, today))
          ? Math.min(element.scrollHeight - element.clientHeight, Math.max(0, Math.round(elapsed * getHourHeight() + 2))) : 0;
        scrollMemory.key = key;
        scrollMemory.offset = element.scrollTop;
      }, {flush: 'post'});
    return () => {
      const days = ranges();
      const first = days[0] ?? ctx.range.startDate;
      const {title, label: titleLabel} = rangeTitles();
      const focus = ctx.focusDate.toPlainDate();
      const from = minHour();
      const to = maxHour();
      const hourHeight = props.options.hourHeight ?? 100;
      const spans = ctx.events.filter(isAllDaySpan);
      const hasPopover = props.options.renderPopover != null;
      const allDay = getAllDayEventSegments(spans, days, ctx.timezoneID);
      const timed = ctx.events.filter((event): event is CalendarInstantEvent => !isAllDaySpan(event));
      const hours = Array.from({length: to - from}, (_, index) => from + index);
      const formatter = new Intl.DateTimeFormat(ctx.locale, {hour: 'numeric', timeZone: 'UTC'});
      const formatHour = (hour: number) => formatter.format(new Date(Date.UTC(2026, 0, 1, hour)));
      const hourNames = new Intl.DateTimeFormat(ctx.locale, {timeZoneName: 'short', timeZone: ctx.timezoneID});
      const abbreviation = hourNames.formatToParts(new Date(plainDateToInstant(first, ctx.timezoneID, 12))).find(part => part.type === 'timeZoneName')?.value ?? ctx.timezoneID;
      function chip(event: CalendarEvent, key: string, style: Record<string, string | number>, day: PlainDate, timedBlock = false) {
        return eventChip(event, ctx, now.value, {key, class: timedBlock ? 'astryx-schedule__time-event' : 'astryx-schedule__all-day-span',
          style, popover: pop, get renderPopover() { return props.options.renderPopover; },
          time: timedBlock, calendar: calendar.value, hidden: !hasPopover,
          allDaySpan: !timedBlock,
          dayLabel: dateLabel(day, ctx.locale, calendar.value, dayLabel), fallbackFocus: () => viewport.value});
      }
      const dateName = (day: PlainDate) => dateLabel(day, ctx.locale, calendar.value, dayLabel);
      const eventNames = (events: readonly CalendarEvent[]) => events.map(event =>
        `${event.title}, ${categoryName(event)}, ${spokenEventTime(event, ctx, calendar.value)}`);
      function accessibilityRow(hour?: number) {
        const header = hour == null ? `${abbreviation} all day` : formatHour(hour);
        return h('div', {role: 'row', key: hour}, [
          h('div', {role: 'rowheader', 'aria-colindex': 1}, header),
          ...days.map((day, i) => {
            const cellEvents = hour == null
              ? spans.filter(event => eventOccursOnDate(event, day, ctx.timezoneID))
              : timed.filter(event => eventOverlapsHour(event, day, hour, ctx.timezoneID));
            return h('div', {
              role: 'gridcell', key: plainDateToISO(day), 'aria-colindex': i + 2,
              'aria-label': [`${dateName(day)} ${hour == null ? 'all day' : header}`, ...eventNames(cellEvents)].join('. '),
            });
          }),
        ]);
      }
      const accessibilityGrid = h('div', {
        role: 'grid', 'aria-label': 'Schedule time grid', 'aria-readonly': true, class: 'astryx-schedule__sr-only',
      }, [
        h('div', {role: 'row'}, [
          h('div', {role: 'columnheader', 'aria-colindex': 1}, 'Time'),
          ...days.map((day, i) => h('div', {
            role: 'columnheader', key: plainDateToISO(day), 'aria-colindex': i + 2,
            'aria-current': plainDateIsEqual(day, focus) ? 'date' : undefined,
          }, dateName(day))),
        ]),
        accessibilityRow(),
        ...hours.map(accessibilityRow),
      ]);
      return frame(ctx, title, [hasPopover ? null : accessibilityGrid,
        h('div', {class: 'astryx-schedule__time-frame'}, [h('div', {
        ...getViewportProps({class: 'astryx-schedule__time-scroll', dir: direction.value, onScroll: rememberScroll}),
        ref: viewport,
      }, [h('div', {...getContentProps({class: 'astryx-schedule__time-grid', style: {
        '--_days': Math.max(1, days.length), '--_hour-height': `${hourHeight}px`,
      }}), ref: contentRef}, [
        h('div', {class: 'astryx-schedule__time-corner', 'aria-hidden': true}),
        ...days.map((day, index) => h('div', {
          key: `heading-${plainDateToISO(day)}`, class: 'astryx-schedule__time-day-heading', 'aria-hidden': true,
          'data-focused': plainDateIsEqual(day, focus) || undefined, style: {gridColumn: index + 2},
        }, [
          h(Heading, {level: ctx.headingLevel, color: 'secondary', display: 'block'}, () => [
            h('span', {class: 'astryx-schedule__time-day-heading-content'}, [
              dateLabel(day, ctx.locale, calendar.value, {weekday: 'short'}),
              h('span', {class: 'astryx-schedule__date-pill'}, dateLabel(day, ctx.locale, calendar.value, {day: 'numeric'})),
            ]),
          ]),
        ])),
        h('div', {class: 'astryx-schedule__all-day-label', 'aria-hidden': true}, abbreviation),
        h('div', {class: 'astryx-schedule__all-day',
          style: {minHeight: allDay.length ? `${3 + Math.max(...allDay.map(segment => segment.level + 1)) * 27}px` : '26px'},
          role: hasPopover ? 'group' : undefined,
          'aria-label': hasPopover ? 'All-day events' : undefined, 'aria-hidden': !hasPopover || undefined}, [
          ...days.map((day, index) => h('div', {
            key: plainDateToISO(day), class: 'astryx-schedule__all-day-cell', 'aria-hidden': true,
            style: {gridColumn: index + 1},
          })),
          ...allDay.map(segment => chip(segment.event, `${plainDateToISO(days[segment.columnStart] ?? first)}/${segment.event.id}`, {
            gridColumn: `${segment.columnStart + 1} / ${segment.columnEnd + 2}`,
            marginBlockStart: `${2 + segment.level * 27}px`,
          }, days[segment.columnStart] ?? first)),
        ]),
        h('div', {class: 'astryx-schedule__hours', 'aria-hidden': true}, hours.slice(1).map((hour, index) => h('span', {
          key: hour, style: {insetBlockStart: `${(index + 1) * hourHeight - 1}px`},
        }, [isolatedTime(formatHour(hour), ctx.locale)]))),
        ...days.map((day, index) => {
          const iso = plainDateToISO(day);
          const layouts = getTimedEventLayouts({
            events: timed.filter(event => eventOccursOnDate(event, day, ctx.timezoneID)),
            day, timezoneID: ctx.timezoneID, minHour: from, maxHour: to,
          });
          const current = now.value > 0 ? getCurrentTimeTop({currentTime: now.value, day, timezoneID: ctx.timezoneID, minHour: from, maxHour: to}) : null;
          return h('div', {key: iso, class: 'astryx-schedule__time-day', 'data-schedule-day': iso,
            style: {gridColumn: index + 2},
            role: hasPopover ? 'group' : undefined, 'aria-label': hasPopover ? dateName(day) : undefined,
            'aria-hidden': !hasPopover || undefined}, [
            ...hours.map(hour => h('div', {key: hour, class: 'astryx-schedule__hour-slot', 'aria-hidden': true})),
            ...layouts.map(item => chip(item.event, `${iso}/${item.event.id}`, {
              insetBlockStart: `calc(${Math.min(100, Math.max(0, item.top))}% + 2px)`,
              blockSize: `calc(${Math.min(100, Math.max(4, item.height))}% - 5px)`,
              insetInlineStart: `calc(${item.columnStart * 100 / item.columnCount}% + var(--spacing-0-5))`,
              inlineSize: `calc(${item.columnSpan * 100 / item.columnCount}% - var(--spacing-0-5) * 2)`,
            }, day, true)),
            current == null ? null : h('div', {class: 'astryx-schedule__now', 'aria-hidden': 'true', style: {insetBlockStart: `calc(${current}% + 2px)`}}),
          ]);
        }),
      ])]), h('div', {class: 'astryx-schedule__time-focus', 'aria-hidden': true})]),
      pop.view()], titleLabel);
    };
  },
});

export const ScheduleWeeklyView = defineComponent({
  props: {options: {type: Object as PropType<ScheduleWeeklyViewOptions>, required: true}},
  setup: props => () => h(TimeGrid, {options: props.options}),
});
export const ScheduleDayView = defineComponent({
  props: {options: {type: Object as PropType<ScheduleTimeGridViewOptions>, required: true}},
  setup: props => () => h(TimeGrid, {options: props.options, single: true}),
});
export const ScheduleListView = defineComponent({
  props: {options: {type: Object as PropType<ScheduleListViewOptions>, required: true}},
  setup() {
    const ctx = useScheduleContext();
    const calendar = useCalendarSystem(undefined, 'Schedule');
    const now = useCurrentTime();
    return () => {
      const today = plainDateFromInstant(now.value, ctx.timezoneID);
      const title = monthRangeTitle(ctx.range.startDate, plainDateAddDays(ctx.range.endDate, -1), ctx.locale, calendar.value);
      return frame(ctx, title, h('div', {class: 'astryx-schedule__agenda'}, enumerateDates(ctx.range.startDate, ctx.range.endDate).flatMap((day, i) => {
        const dayEvents = ctx.events.filter(event => eventOccursOnDate(event, day, ctx.timezoneID));
        const isToday = now.value > 0 && plainDateIsEqual(day, today);
        if (i && !isToday && !dayEvents.length) return [];
        const rows: VNodeChild[] = dayEvents.map(event => eventChip(event, ctx, now.value, {key: event.id, agenda: true}));
        if (isToday && !ctx.isLoading) {
          const index = dayEvents.findIndex(event => !isDayEvent(event) && event.start > now.value);
          rows.splice(index < 0 ? rows.length : index, 0, h('div', {key: agendaCurrentTimeKey, class: 'astryx-schedule__agenda-now', 'aria-hidden': 'true'}));
        }
        return h('section', {key: plainDateToISO(day), class: 'astryx-schedule__agenda-day'}, [
          h(Heading, {level: ctx.headingLevel, color: 'secondary', display: 'block',
            'aria-current': isToday ? 'date' : undefined,
            'aria-label': dateLabel(day, ctx.locale, calendar.value, dayLabel)}, () => [
            h('span', {class: 'astryx-schedule__date-pill'}, [
              h('span', {class: 'astryx-schedule__agenda-date-number'}, dateLabel(day, ctx.locale, calendar.value, {day: 'numeric'})),
            ]),
            dateLabel(day, ctx.locale, calendar.value, {weekday: 'short'}),
          ]),
          h('div', rows),
        ]);
      })));
    };
  },
});
