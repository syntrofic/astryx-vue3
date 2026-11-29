// Copyright (c) Meta Platforms, Inc. and affiliates.
// Ported from @astryxdesign/core@0.7.17 src/Field/useEntryErrorReport.ts.

import {computed, onBeforeUnmount, shallowRef, toValue, watch, type MaybeRefOrGetter} from 'vue';
import type {InputStatus} from '../components/Field';

interface EntryError {
  kind: string;
  text: string;
}

export function isSameEntryError<E extends EntryError>(a: E | null, b: E | null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  const keys = new Set([
    ...(Object.keys(a) as Array<keyof E>),
    ...(Object.keys(b) as Array<keyof E>),
  ]);
  for (const key of keys) {
    if (!Object.is(a[key], b[key])) return false;
  }
  return true;
}

interface EntryErrorReportOptions<E extends EntryError> {
  entryError: MaybeRefOrGetter<E | null>;
  rejectionMessage: MaybeRefOrGetter<string | null>;
  status: MaybeRefOrGetter<InputStatus | undefined>;
  isStatusAnnounced: MaybeRefOrGetter<boolean>;
  callerErrorPrecedence: 'always' | 'withCallback';
  getEntryErrorCallback: () => ((error: E | null) => void) | undefined;
}

export function useEntryErrorReport<E extends EntryError>(options: EntryErrorReportOptions<E>) {
  const heardEntryError = shallowRef<E | null>(null);
  let reportedEntryError: E | null = null;
  const hasCallback = computed(() => options.getEntryErrorCallback() != null);
  const isCallerBehind = computed(() =>
    hasCallback.value && !isSameEntryError(toValue(options.entryError), heardEntryError.value),
  );
  const callerErrorMessage = computed(() => {
    const status = toValue(options.status);
    return (options.callerErrorPrecedence === 'always' || hasCallback.value) &&
      status?.type === 'error' && status.message ? status.message : null;
  });
  const fieldStatus = computed<InputStatus | undefined>(() => {
    const message = toValue(options.rejectionMessage);
    return message === null || isCallerBehind.value || callerErrorMessage.value !== null
      ? toValue(options.status)
      : {type: 'error', message};
  });

  const hasRejection = computed(() => toValue(options.rejectionMessage) !== null);
  const shownErrorMessage = computed(() => {
    const status = fieldStatus.value;
    return status?.type === 'error' ? status.message ?? null : null;
  });
  // Capture the error message that stood before the rejection. When Field
  // announces a different message, the local alert stops repeating it.
  const repeatableStatus = shallowRef({message: shownErrorMessage.value, isRepeatable: true});
  watch([hasRejection, shownErrorMessage], ([isRejected, message]) => {
    if (!hasCallback.value) return;
    const previous = repeatableStatus.value;
    if (!isRejected && (previous.message !== message || !previous.isRepeatable)) {
      repeatableStatus.value = {message, isRepeatable: true};
    } else if (isRejected && previous.isRepeatable && previous.message !== message) {
      repeatableStatus.value = {message: previous.message, isRepeatable: false};
    }
  });

  const alertMessage = computed(() => {
    const rejection = toValue(options.rejectionMessage);
    if (rejection === null || isCallerBehind.value) return '';
    const callerMessage = callerErrorMessage.value;
    const isAnnounced = toValue(options.isStatusAnnounced);
    if (callerMessage === null) return isAnnounced ? '' : rejection;
    if (!hasCallback.value) return rejection;
    const {message, isRepeatable} = repeatableStatus.value;
    return !isAnnounced || (isRepeatable && message === callerMessage) ? callerMessage : '';
  });

  function reportEntryError(error: E | null): void {
    const callback = options.getEntryErrorCallback();
    if (!callback) return;
    heardEntryError.value = error;
    if (isSameEntryError(error, reportedEntryError)) return;
    reportedEntryError = error;
    callback(error);
  }

  // Prop changes first render with the caller's status, then report the
  // rejection so the caller can supply a message in the next update.
  watch([() => toValue(options.entryError), options.getEntryErrorCallback], ([error, callback]) => {
    if (!callback) return;
    if (!isSameEntryError(error, reportedEntryError)) {
      reportedEntryError = error;
      callback(error);
    }
    if (!isSameEntryError(error, heardEntryError.value)) heardEntryError.value = error;
  }, {flush: 'post'});

  onBeforeUnmount(() => {
    if (reportedEntryError === null) return;
    reportedEntryError = null;
    options.getEntryErrorCallback()?.(null);
  });

  return {fieldStatus, alertMessage, reportEntryError};
}

/** Native date controls show a rejection but report only typed-text errors to callers. */
export function useNativeDateRejectionStatus(
  rejectionMessage: MaybeRefOrGetter<string | null>,
  status: MaybeRefOrGetter<InputStatus | undefined>,
  hasEntryErrorCallback: MaybeRefOrGetter<boolean>,
  isStatusAnnounced: MaybeRefOrGetter<boolean>,
) {
  const callerErrorMessage = computed(() => {
    const current = toValue(status);
    return toValue(hasEntryErrorCallback) && current?.type === 'error' && current.message
      ? current.message
      : null;
  });
  const isRejected = computed(() => toValue(rejectionMessage) !== null);
  const repeatedMessage = shallowRef<string | null>(null);
  watch([isRejected, callerErrorMessage], ([rejected, message], [wasRejected]) => {
    if (rejected !== wasRejected) repeatedMessage.value = rejected ? message : null;
    else if (repeatedMessage.value !== message) repeatedMessage.value = null;
  });

  const fieldStatus = computed<InputStatus | undefined>(() => {
    const message = toValue(rejectionMessage);
    return message !== null && callerErrorMessage.value === null ? {type: 'error', message} : toValue(status);
  });
  const alertMessage = computed(() => {
    const message = toValue(rejectionMessage);
    if (message === null) return '';
    const callerMessage = callerErrorMessage.value;
    if (!toValue(isStatusAnnounced)) return callerMessage ?? message;
    return callerMessage !== null && callerMessage === repeatedMessage.value ? callerMessage : '';
  });

  return {isRejected, fieldStatus, alertMessage};
}
