// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CalendarEvent, Instant} from './types';

type Loader = (start: Instant, end: Instant) => Promise<readonly CalendarEvent[]>;
type EventRecord =
  | {status: 'pending'; settled: Promise<void>}
  | {status: 'fulfilled'; events: readonly CalendarEvent[]}
  | {status: 'rejected'; error: unknown};
type RangeRecord = {current: EventRecord};
const cache = new WeakMap<Loader, Map<string, RangeRecord>>();
export function getRangeEvents(loader: Loader, start: Instant, end: Instant) {
  let ranges = cache.get(loader);
  if (!ranges) {
    ranges = new Map();
    cache.set(loader, ranges);
  }
  const key = `${start}:${end}`;
  let record = ranges.get(key);
  if (!record) {
    const settled = Promise.resolve().then(() => loader(start, end)).then(
      events => { entry.current = {status: 'fulfilled', events}; },
      error => { entry.current = {status: 'rejected', error}; },
    );
    const entry: RangeRecord = {current: {status: 'pending', settled}};
    ranges.set(key, entry);
    record = entry;
  }
  return record;
}
