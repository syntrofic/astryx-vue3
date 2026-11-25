// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from @astryxdesign/core@0.7.17 src/TimeInput/useTypedTime.ts.

import {computed, ref, toValue, watch, type MaybeRefOrGetter} from 'vue';
import type {InputStatus} from '../components/Field';
import type {TimeInputEntryError} from '../components/TimeInput';
import {isLocaleTimeComplete, parseLocaleTime, type HourFormat} from '../utils/timeFormat';
import {isTimeInRange, type ISOTimeString} from '../utils/timeParser';
import {isSameEntryError, useEntryErrorReport} from './useEntryErrorReport';

interface TypedTimeOptions {
  value: MaybeRefOrGetter<ISOTimeString | undefined>;
  locale: MaybeRefOrGetter<string>;
  hourFormat: MaybeRefOrGetter<HourFormat>;
  hasSeconds: MaybeRefOrGetter<boolean>;
  min: MaybeRefOrGetter<ISOTimeString | undefined>;
  max: MaybeRefOrGetter<ISOTimeString | undefined>;
  isDisabled: MaybeRefOrGetter<boolean>;
  isLocked: MaybeRefOrGetter<boolean>;
  hasTypedField: MaybeRefOrGetter<boolean>;
  errorMessage: MaybeRefOrGetter<string>;
  isStatusAnnounced: MaybeRefOrGetter<boolean>;
  status: MaybeRefOrGetter<InputStatus | undefined>;
  entryErrorBehavior: MaybeRefOrGetter<'complete' | 'blur-or-enter'>;
  getEntryErrorCallback?: () => ((error: TimeInputEntryError | null) => void) | undefined;
}

interface Draft {
  time: ISOTimeString | null;
  rejection: TimeInputEntryError | null;
  isComplete: boolean;
}

type SurfaceRejection = 'none' | 'held' | 'shown';
const EMPTY_DRAFT: Draft = {time: null, rejection: null, isComplete: false};

export function useTypedTime(options: TypedTimeOptions) {
  const value = () => toValue(options.value);
  const isDisabled = () => toValue(options.isDisabled);
  const hasTypedField = () => toValue(options.hasTypedField);
  const revealsComplete = computed(() => toValue(options.entryErrorBehavior) === 'complete');
  const pendingInput = ref<string | null>(null);
  const committedBy = ref<'enter' | 'blur' | null>(null);
  const keptCommits = ref(0);
  const keptRejection = ref<TimeInputEntryError | null>(null);
  const surfaceRejection = ref<SurfaceRejection>('none');
  let lastCommitted: {time: ISOTimeString | undefined} | null = null;

  function readDraft(text: string): Draft {
    if (!text.trim()) return EMPTY_DRAFT;
    const locale = toValue(options.locale);
    const hasSeconds = toValue(options.hasSeconds);
    const time = parseLocaleTime(text, locale, hasSeconds);
    if (time === null) return {time: null, rejection: {kind: 'unreadable', text}, isComplete: false};
    if (!isTimeInRange(time, toValue(options.min), toValue(options.max))) {
      return {
        time: null,
        rejection: {kind: 'outOfRange', text, value: time},
        isComplete: isLocaleTimeComplete(text, locale, toValue(options.hourFormat), hasSeconds),
      };
    }
    return {time, rejection: null, isComplete: true};
  }

  function drop(): void {
    pendingInput.value = null;
    committedBy.value = null;
    keptRejection.value = null;
  }

  watch([value, keptCommits], ([next, count], [previous, previousCount]) => {
    if (Object.is(next, previous) || count !== previousCount) return;
    surfaceRejection.value = 'none';
    if (lastCommitted !== null && next === lastCommitted.time) return;
    lastCommitted = null;
    drop();
  });
  watch(isDisabled, disabled => {
    if (!disabled) return;
    drop();
    surfaceRejection.value = 'none';
  });
  watch(hasTypedField, typed => {
    surfaceRejection.value = 'none';
    if (!typed) drop();
  });

  const draft = computed(() => pendingInput.value === null ? EMPTY_DRAFT : readDraft(pendingInput.value));
  const freshRejection = computed(() => committedBy.value !== null || (revealsComplete.value && draft.value.isComplete)
    ? draft.value.rejection
    : null);
  watch([() => draft.value.rejection !== null, freshRejection], ([hasRejection, fresh]) => {
    if (!hasRejection) keptRejection.value = null;
    else if (fresh !== null && !isSameEntryError(fresh, keptRejection.value)) keptRejection.value = fresh;
  }, {flush: 'sync'});

  const entryError = computed(() => toValue(options.isLocked) || draft.value.rejection === null
    ? null
    : freshRejection.value ?? keptRejection.value);
  const isSurfaceRejectionShown = computed(() => !toValue(options.isLocked) &&
    (surfaceRejection.value === 'shown' || (revealsComplete.value && surfaceRejection.value === 'held')));
  const isRejected = computed(() => entryError.value !== null || isSurfaceRejectionShown.value);
  const isNameOnHiddenInput = computed(() => committedBy.value === 'blur' && pendingInput.value !== null);

  const {fieldStatus, alertMessage, reportEntryError} = useEntryErrorReport({
    entryError,
    rejectionMessage: () => isRejected.value ? toValue(options.errorMessage) : null,
    status: options.status,
    isStatusAnnounced: options.isStatusAnnounced,
    callerErrorPrecedence: 'always',
    getEntryErrorCallback: options.getEntryErrorCallback ?? (() => undefined),
  });

  function reportIfEditable(error: TimeInputEntryError | null): void {
    if (!toValue(options.isLocked)) reportEntryError(error);
  }

  function handleChange(text: string): ISOTimeString | null {
    if (isDisabled()) return null;
    committedBy.value = null;
    pendingInput.value = text;
    const next = draft.value;
    if (next.rejection === null || (revealsComplete.value && next.isComplete)) reportIfEditable(next.rejection);
    if (next.time === null || next.time === value()) return null;
    lastCommitted = {time: next.time};
    return next.time;
  }

  function reset(): void {
    drop();
    reportEntryError(null);
  }

  function commit(trigger: 'enter' | 'blur'): ISOTimeString | undefined | null {
    if (pendingInput.value === null || isDisabled()) return null;
    const current = draft.value;
    if (current.rejection !== null) {
      if (committedBy.value !== 'blur') committedBy.value = trigger;
      keptCommits.value += 1;
      reportIfEditable(current.rejection);
      return null;
    }
    if (trigger === 'blur') reset();
    const time = current.time ?? undefined;
    if (time === value()) return null;
    lastCommitted = {time};
    return time;
  }

  function setSurfaceRejected(rejected: boolean): void {
    surfaceRejection.value = !rejected ? 'none'
      : revealsComplete.value || surfaceRejection.value === 'shown' ? 'shown' : 'held';
  }

  function commitSurface(): void {
    if (!isDisabled() && surfaceRejection.value === 'held') surfaceRejection.value = 'shown';
  }

  return {
    pendingInput,
    fieldStatus,
    alertMessage,
    isRejected,
    isNameOnHiddenInput,
    isSurfaceRejectionShown,
    setSurfaceRejected,
    commitSurface,
    handleChange,
    commit,
    reset,
  };
}
