// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/DateInput/useTypedDate.ts（819 行）

/**
 * @file DateInput.useTypedDate.ts
 * @input 字段的 format/min/max/dateConstraints、值、禁用/状态、entryErrorBehavior
 * @output `useTypedDateField`：输入文本、日期解析结果、拒绝消息、提交/重置与
 *   `onEntryErrorChange` 报告（DateInput / DateTimeInput 共享的 typed entry）
 * @position DateInput 的输入/解析状态机。
 *
 * 已登记差异（docs/parity/DateInput.md）：
 * - 使用字段族共享的 `useEntryErrorReport`。保留 value 与 kept-commit
 *   同帧时输入不被替换的语义。React render-phase state 的
 *   极端调度差异（丢弃的渲染）在 Vue 中不存在。
 * - `calendar`：官方全部 16 种 ECMA-402 历法（`i18n/calendarDateParser.ts` +
 *   `i18n/calendarMath.ts`）；locale 取 Provider `useLocale()`；UI 文案仍是本地英文
 *   `DateInput.strings.ts`（2026-11-25 起走共享 i18n），见 parity 文档偏差 9。
 */

import {
  computed,
  ref,
  toValue,
  unref,
  watch,
  type MaybeRef,
  type MaybeRefOrGetter,
} from 'vue';
import {useEntryErrorReport} from '../../composables/useEntryErrorReport';
import type {
  DateInputEntryError,
  DateInputFormat,
  DateInputStatus,
  EntryErrorBehavior,
  ISODateString,
} from './DateInput.types';
import {
  getCalendarDateLexicon,
  parseCalendarDate,
  parseDateInput,
  plainDateFromISO,
  plainDateIsAfter,
  plainDateIsBefore,
  plainDateToISO,
  plainDateToday,
  calendarDisplayName,
  formatCalendarDateHint,
  formatCalendarDateText,
  nearestAcceptedDate,
  type CalendarDateParseResult,
  type PlainDate,
  type SharedDateFormat,
} from './DateInput.date';
import {
  isGregorianCalendar,
  type CalendarSystem,
} from '../../i18n/calendarSystem';
import {useCalendarSystem, resolveShownCalendar} from '../../i18n/useCalendarSystem';
import {useLocale} from '../../i18n';
import {useDateInputStrings} from './DateInput.strings';

/** 官方 `TypedDateError`。 */
export type TypedDateError = 'unreadable' | 'nonexistent' | 'outOfRange';

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function isOutsideBounds(
  date: PlainDate,
  min: ISODateString | undefined,
  max: ISODateString | undefined,
): boolean {
  return (
    (min != null && plainDateIsBefore(date, plainDateFromISO(min))) ||
    (max != null && plainDateIsAfter(date, plainDateFromISO(max)))
  );
}

/** 官方 `typedDateError`。 */
export function typedDateError(
  result: CalendarDateParseResult | null,
  isCommitted: boolean,
  entryErrorBehavior: EntryErrorBehavior,
): TypedDateError | null {
  if (result == null) return null;
  if (
    (result.kind === 'unreadable' || result.kind === 'incomplete') &&
    isCommitted
  ) {
    return 'unreadable';
  }
  if (
    (result.kind === 'nonexistent' || result.kind === 'outOfRange') &&
    (isCommitted || (result.isComplete && entryErrorBehavior === 'complete'))
  ) {
    return result.kind;
  }
  return null;
}

function isAcceptedDate(result: CalendarDateParseResult): boolean {
  return result.kind === 'value' && result.isComplete;
}

/** 官方 `dateEntryError`。 */
function dateEntryError(
  result: CalendarDateParseResult | null,
  isCommitted: boolean,
  text: string,
  min: ISODateString | undefined,
  max: ISODateString | undefined,
  entryErrorBehavior: EntryErrorBehavior,
): DateInputEntryError | null {
  const error = typedDateError(result, isCommitted, entryErrorBehavior);
  if (error == null || result == null) return null;
  if (result.kind === 'incomplete') return {kind: 'incomplete', text};
  if (result.kind === 'outOfRange') {
    return {
      kind: isOutsideBounds(result.date, min, max)
        ? 'outOfRange'
        : 'unavailable',
      text,
      date: plainDateToISO(result.date),
    };
  }
  return {kind: error, text};
}

export interface UseTypedDateOptions {
  /** The component that names itself in development warnings. */
  source?: string;
  /** The field's own calendar; the provider's calendar applies otherwise. */
  calendar?: MaybeRefOrGetter<string | undefined>;
  format: MaybeRefOrGetter<DateInputFormat | ((value: ISODateString) => string)>;
  min?: MaybeRefOrGetter<ISODateString | undefined>;
  max?: MaybeRefOrGetter<ISODateString | undefined>;
  isDateDisabled: (date: PlainDate) => boolean;
}

export interface TypedDate {
  /** The resolved calendar, for the field's Calendar. */
  calendar: CalendarSystem;
  prepare: () => void;
  parse: (text: string) => CalendarDateParseResult;
  formatCommitted: (value: ISODateString) => string;
  getFormatHint: () => string | null;
  calendarDescription: string | null;
  errorMessage: (result: CalendarDateParseResult) => string;
}

/**
 * Typed entry for a date text field in the active calendar. Values stay
 * Gregorian; the calendar changes only what people type and read.
 */
export function useTypedDate({
  source = 'DateInput',
  calendar: calendarSource,
  format: formatSource,
  min: minSource,
  max: maxSource,
  isDateDisabled,
}: UseTypedDateOptions): TypedDate {
  const locale = useLocale();
  const strings = useDateInputStrings();
  const providerCalendar = useCalendarSystem(undefined, source);
  const calendar = computed(() =>
    resolveShownCalendar(
      toValue(calendarSource) ?? providerCalendar.value ?? 'gregory',
      source,
    ),
  );
  const isGregorian = computed(() => isGregorianCalendar(calendar.value));

  const prepare = () => {
    getCalendarDateLexicon(locale.value, calendar.value);
  };

  const parse = (text: string): CalendarDateParseResult => {
    const format = toValue(formatSource);
    const result = parseCalendarDate(
      text,
      getCalendarDateLexicon(locale.value, calendar.value),
      {
        isoIsGregorian: format === 'system_date',
        isDateDisabled,
      },
    );
    if (
      !isGregorian.value ||
      (result.kind !== 'unreadable' && result.kind !== 'nonexistent')
    ) {
      return result;
    }
    // Gregorian text that only parseDateInput reads still commits, on Enter
    // or blur only: it is never complete while the person types. This
    // includes a day-first date in a month-first locale, which
    // parseDateInput reads by swapping the order.
    const date = parseDateInput(text, locale.value);
    if (date == null) {
      return result;
    }
    return isDateDisabled(date)
      ? {kind: 'outOfRange', date, isComplete: false}
      : {kind: 'value', date, isComplete: false};
  };

  const formatCommitted = (value: ISODateString): string => {
    const format = toValue(formatSource);
    return typeof format === 'function'
      ? format(value)
      : formatCalendarDateText(
          plainDateFromISO(value),
          format as SharedDateFormat,
          locale.value,
          calendar.value,
        );
  };

  const getFormatHint = (): string | null => {
    if (isGregorian.value) {
      return null;
    }
    const example = nearestAcceptedDate(plainDateToday(), {
      min: toValue(minSource) != null ? plainDateFromISO(toValue(minSource)!) : null,
      max: toValue(maxSource) != null ? plainDateFromISO(toValue(maxSource)!) : null,
      isDateDisabled,
    });
    return strings.formatHint(
      formatCalendarDateHint(example, locale.value, calendar.value),
    );
  };

  const calendarName = computed(() =>
    calendarDisplayName(calendar.value, locale.value),
  );

  const isProviderCalendar = computed(() =>
    isGregorian.value
      ? isGregorianCalendar(providerCalendar.value)
      : calendar.value === providerCalendar.value,
  );

  const errorMessage = (result: CalendarDateParseResult): string => {
    const format = toValue(formatSource);
    const min = toValue(minSource);
    const max = toValue(maxSource);
    if (result.kind === 'nonexistent') {
      return isProviderCalendar.value
        ? strings.nonexistentDate()
        : strings.nonexistentDate(calendarName.value);
    }
    if (result.kind === 'outOfRange') {
      const boundFormat =
        typeof format === 'function' ? 'date_long' : (format as SharedDateFormat);
      const writeBound = (bound: ISODateString) =>
        formatCalendarDateText(
          plainDateFromISO(bound),
          boundFormat,
          locale.value,
          calendar.value,
        );
      const bounds = !isOutsideBounds(result.date, min, max)
        ? 'none'
        : min != null && max != null
          ? 'both'
          : min != null
            ? 'min'
            : 'max';
      if (bounds === 'both') {
        return strings.outOfRangeBoth(
          writeBound(min!),
          writeBound(max!),
        );
      }
      if (bounds === 'min') {
        return strings.outOfRangeMin(writeBound(min!));
      }
      if (bounds === 'max') {
        return strings.outOfRangeMax(writeBound(max!));
      }
      return strings.outOfRangeOther;
    }
    return strings.invalidDate;
  };

  return {
    calendar: calendar.value,
    prepare,
    parse,
    formatCommitted,
    getFormatHint,
    calendarDescription: isProviderCalendar.value
      ? null
      : strings.calendarDescription(calendarName.value),
    errorMessage,
  };
}

export interface UseTypedDateFieldOptions extends UseTypedDateOptions {
  value: MaybeRefOrGetter<ISODateString | undefined>;
  shownValue: MaybeRefOrGetter<ISODateString | undefined>;
  onChange: (value: ISODateString) => void;
  onClear: () => void;
  onTypedDate?: (value: ISODateString) => void;
  isDisabled: MaybeRefOrGetter<boolean>;
  status?: MaybeRefOrGetter<DateInputStatus | undefined>;
  isStatusAnnounced: MaybeRefOrGetter<boolean>;
  onEntryErrorChange?: MaybeRef<((error: DateInputEntryError | null) => void) | undefined>;
  hasPlaceholder: MaybeRefOrGetter<boolean>;
  entryErrorBehavior: MaybeRefOrGetter<EntryErrorBehavior>;
}

export interface TypedDateField {
  typedDate: TypedDate;
  /** The resolved calendar, for the field's Calendar. */
  calendar: CalendarSystem;
  /** Names the calendar when it is not the provider's calendar, else null. */
  calendarDescription: string | null;
  displayValue: string;
  formatHint: string | null;
  isPending: boolean;
  hiddenFormValue: string | null;
  isInvalid: boolean;
  fieldStatus: DateInputStatus | undefined;
  alertMessage: string;
  handleChange: (text: string) => void;
  commit: () => void;
  handleFocus: () => void;
  handleBlur: () => void;
  reset: () => void;
}

/** 官方 `useTypedDateField`。 */
export function useTypedDateField(
  options: UseTypedDateFieldOptions,
): TypedDateField {
  const {onChange, onClear, onTypedDate} = options;
  const typedDate = useTypedDate(options);
  const value = () => toValue(options.value);
  const isDisabled = () => toValue(options.isDisabled);

  // Typed text, or null when the field shows the committed value.
  const pendingInput = ref<string | null>(null);
  // Set when Enter or blur keeps rejected text so the person can correct it.
  const isRejectionCommitted = ref(false);
  // Counts each Enter or blur that keeps rejected text.
  const keptCommits = ref(0);
  // Rejected text whose rejection stays shown while an edit leaves the entry
  // rejected or unfinished.
  const keptText = ref<string | null>(null);
  const isFocused = ref(false);
  const lastFired = ref<{date: ISODateString | undefined; epoch: number}>({
    date: undefined,
    epoch: 0,
  });
  const firedEpoch = ref(0);
  const lastFiredDate = computed(() =>
    lastFired.value.epoch === firedEpoch.value ? lastFired.value.date : undefined,
  );

  const typedResult = computed<CalendarDateParseResult | null>(() => {
    const text = pendingInput.value;
    return text !== null && text.trim() ? typedDate.parse(text) : null;
  });
  const ownError = computed(() =>
    typedDateError(
      typedResult.value,
      isRejectionCommitted.value,
      toValue(options.entryErrorBehavior),
    ),
  );
  const keptResult = computed(() => {
    if (
      ownError.value == null &&
      keptText.value !== null &&
      typedResult.value != null &&
      !isAcceptedDate(typedResult.value)
    ) {
      return typedDate.parse(keptText.value);
    }
    return null;
  });
  const shown = computed<{text: string; result: CalendarDateParseResult} | null>(
    () => {
      if (isDisabled()) return null;
      if (
        ownError.value != null &&
        typedResult.value != null &&
        pendingInput.value !== null
      ) {
        return {text: pendingInput.value, result: typedResult.value};
      }
      if (
        keptResult.value != null &&
        keptText.value !== null &&
        typedDateError(
          keptResult.value,
          true,
          toValue(options.entryErrorBehavior),
        ) != null
      ) {
        return {text: keptText.value, result: keptResult.value};
      }
      return null;
    },
  );
  const errorMessage = computed(() =>
    shown.value != null ? typedDate.errorMessage(shown.value.result) : null,
  );
  const entryError = computed(() =>
    shown.value != null
      ? dateEntryError(
          shown.value.result,
          true,
          shown.value.text,
          toValue(options.min),
          toValue(options.max),
          toValue(options.entryErrorBehavior),
        )
      : null,
  );
  const shownText = computed(() => shown.value?.text ?? null);
  const isKeptUnreadable = computed(
    () =>
      isRejectionCommitted.value &&
      typedResult.value?.kind === 'unreadable',
  );

  const {fieldStatus, alertMessage, reportEntryError} = useEntryErrorReport({
    entryError,
    rejectionMessage: errorMessage,
    status: () => toValue(options.status),
    isStatusAnnounced: options.isStatusAnnounced,
    callerErrorPrecedence: 'withCallback',
    getEntryErrorCallback: () => unref(options.onEntryErrorChange),
  });

  // ---------------------------------------------------------------------------
  // 官方 useValueReplacesEntry：value 与 kept-commit 同帧时保留输入
  // ---------------------------------------------------------------------------
  const rendered = {value: value(), keepSignal: keptCommits.value};
  watch(
    [() => value(), keptCommits],
    ([nextValue, nextKeepSignal]) => {
      const isNewValue = nextValue !== rendered.value;
      const isKeptNow = nextKeepSignal !== rendered.keepSignal;
      rendered.value = nextValue;
      rendered.keepSignal = nextKeepSignal;
      const isEntryReplaced = isNewValue && !isKeptNow;
      if (isEntryReplaced) {
        if (nextValue !== lastFiredDate.value) {
          firedEpoch.value += 1;
          if (pendingInput.value !== null) {
            pendingInput.value = null;
            isRejectionCommitted.value = false;
            keptText.value = null;
          }
        }
      }
    },
  );

  // A re-enabled field showing text whose date typing already reported gives
  // way to the field's value (official render-phase adjustment).
  const wasDisabled = ref(isDisabled());
  watch(isDisabled, next => {
    if (next === wasDisabled.value) return;
    wasDisabled.value = next;
    if (
      !next &&
      !isFocused.value &&
      typedResult.value?.kind === 'value' &&
      plainDateToISO(typedResult.value.date) === lastFiredDate.value
    ) {
      firedEpoch.value += 1;
      pendingInput.value = null;
      isRejectionCommitted.value = false;
      keptText.value = null;
    }
  });

  function report(date: ISODateString): boolean {
    if (date === value() || date === lastFiredDate.value) return false;
    lastFired.value = {date, epoch: firedEpoch.value};
    onChange(date);
    return true;
  }

  function handleChange(text: string): void {
    if (isDisabled()) return;
    const result = typedDate.parse(text);
    const isEmpty = !text.trim();
    const currentShownText = shownText.value;
    const currentEntryError = entryError.value;
    const error = isEmpty
      ? null
      : dateEntryError(
          result,
          false,
          text,
          toValue(options.min),
          toValue(options.max),
          toValue(options.entryErrorBehavior),
        );
    const nextKeptText =
      error != null || isEmpty || isAcceptedDate(result)
        ? null
        : currentShownText;
    pendingInput.value = text;
    isRejectionCommitted.value = false;
    keptText.value = nextKeptText;
    reportEntryError(error ?? (nextKeptText !== null ? currentEntryError : null));
    if (result.kind === 'value' && result.isComplete) {
      const date = plainDateToISO(result.date);
      if (report(date)) onTypedDate?.(date);
    }
  }

  function reset(): void {
    pendingInput.value = null;
    isRejectionCommitted.value = false;
    keptText.value = null;
    reportEntryError(null);
  }

  function commit(): void {
    if (pendingInput.value === null || isDisabled()) return;
    const text = pendingInput.value;
    if (!text.trim()) {
      onClear();
      reset();
      return;
    }
    const result = typedDate.parse(text);
    if (
      result.kind === 'unreadable' ||
      result.kind === 'incomplete' ||
      result.kind === 'nonexistent' ||
      result.kind === 'outOfRange'
    ) {
      isRejectionCommitted.value = true;
      keptCommits.value += 1;
      keptText.value = null;
      reportEntryError(
        dateEntryError(
          result,
          true,
          text,
          toValue(options.min),
          toValue(options.max),
          toValue(options.entryErrorBehavior),
        ),
      );
      return;
    }
    if (result.kind === 'value') {
      report(plainDateToISO(result.date));
    }
    lastFired.value = {date: undefined, epoch: firedEpoch.value};
    reset();
  }

  function handleFocus(): void {
    isFocused.value = true;
    typedDate.prepare();
  }

  function handleBlur(): void {
    isFocused.value = false;
    commit();
  }

  const committedText = computed(() => {
    const shownValue = toValue(options.shownValue);
    return shownValue != null && ISO_RE.test(shownValue)
      ? typedDate.formatCommitted(shownValue)
      : '';
  });
  const displayValue = computed(
    () => pendingInput.value ?? committedText.value,
  );
  const formatHint = computed(() =>
    !toValue(options.hasPlaceholder) &&
    isFocused.value &&
    !displayValue.value
      ? typedDate.getFormatHint()
      : null,
  );
  const isPending = computed(
    () => pendingInput.value !== null && !isKeptUnreadable.value,
  );
  const hiddenFormValue = computed(() =>
    isKeptUnreadable.value ? committedText.value : null,
  );

  return {
    typedDate,
    get calendar() {
      return typedDate.calendar;
    },
    get calendarDescription() {
      return typedDate.calendarDescription;
    },
    get displayValue() {
      return displayValue.value;
    },
    get formatHint() {
      return formatHint.value;
    },
    get isPending() {
      return isPending.value;
    },
    get hiddenFormValue() {
      return hiddenFormValue.value;
    },
    get isInvalid() {
      return shown.value != null;
    },
    get fieldStatus() {
      return fieldStatus.value;
    },
    get alertMessage() {
      return alertMessage.value;
    },
    handleChange,
    commit,
    handleFocus,
    handleBlur,
    reset,
  };
}

/** 供 DateInput.vue 判断当前日期是否被 min/max/dateConstraints 拒绝。 */
export function createDateConstraintCheck(
  min: MaybeRefOrGetter<ISODateString | undefined>,
  max: MaybeRefOrGetter<ISODateString | undefined>,
  constraints: MaybeRefOrGetter<
    ReadonlyArray<(date: Date) => boolean> | undefined
  >,
): (date: PlainDate) => boolean {
  return (date: PlainDate) => {
    const minValue = toValue(min);
    const maxValue = toValue(max);
    if (minValue != null && plainDateIsBefore(date, plainDateFromISO(minValue))) {
      return true;
    }
    if (maxValue != null && plainDateIsAfter(date, plainDateFromISO(maxValue))) {
      return true;
    }
    const list = toValue(constraints);
    if (list == null || list.length === 0) return false;
    const native = new Date(date.year, date.month - 1, date.day);
    return list.some(constraint => !constraint(native));
  };
}

/** 官方 `plainDateToday` 的再导出（日历弹层初始月用）。 */
export {plainDateToday};
