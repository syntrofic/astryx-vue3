// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {SearchableItem, SearchSource} from '@syntrofic/core/Typeahead';

export const fruits: SearchableItem[] = [
  {id: '1', label: 'Apple'},
  {id: '2', label: 'Banana'},
  {id: '3', label: 'Cherry'},
  {id: '4', label: 'Date'},
  {id: '5', label: 'Elderberry'},
  {id: '6', label: 'Fig'},
  {id: '7', label: 'Grape'},
  {id: '8', label: 'Honeydew'},
];

export const fruitSource: SearchSource = {
  search: (query: string) =>
    fruits.filter(f => f.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => fruits.slice(0, 5),
};

/**
 * A value longer than the input's own width — the case that used to collapse
 * the field onto its value, and then to run under the clear button.
 */
export const longFruit: SearchableItem = {
  id: '9',
  label: 'Elderberry and Blackcurrant Preserve',
};

export const longFruitSource: SearchSource = {
  search: (query: string) =>
    [...fruits, longFruit].filter(f =>
      f.label.toLowerCase().includes(query.toLowerCase()),
    ),
  bootstrap: () => [longFruit, ...fruits.slice(0, 4)],
};

/**
 * A remote source, near enough. The busy state only exists between the
 * keystroke and the response, so a synchronous source never shows it — which
 * is why the indicator went unexercised long enough to ship as a clock.
 */
export const slowFruitSource: SearchSource = {
  search: (query: string) =>
    new Promise(resolve => {
      setTimeout(
        () =>
          resolve(
            fruits.filter(f =>
              f.label.toLowerCase().includes(query.toLowerCase()),
            ),
          ),
        1200,
      );
    }),
  bootstrap: () =>
    new Promise(resolve => setTimeout(() => resolve(fruits.slice(0, 5)), 1200)),
};

const localPeople: SearchableItem[] = [
  {id: 'u1', label: 'Bea Lin'},
  {id: 'u2', label: 'Ben Ortiz'},
  {id: 'u3', label: 'Benita Ruiz'},
  {id: 'u4', label: 'Bo Park'},
];
const directoryPeople: SearchableItem[] = [
  ...localPeople,
  {id: 'u7', label: 'Ben Shah'},
  {id: 'u8', label: 'Bennett Cole'},
  {id: 'u9', label: 'Bea Novak'},
];

function matchPeople(people: SearchableItem[], query: string) {
  const lower = query.toLowerCase();
  return people.filter(person =>
    person.label
      .toLowerCase()
      .split(' ')
      .some(word => word.startsWith(lower)),
  );
}

export function peopleSource(): SearchSource {
  let pendingDirectoryRequest: {
    timer: ReturnType<typeof setTimeout>;
    reject: (reason: Error) => void;
  } | null = null;
  return {
    bootstrap: () => localPeople,
    cancel() {
      // Settle the cancelled search so the field stops being busy.
      if (pendingDirectoryRequest != null) {
        clearTimeout(pendingDirectoryRequest.timer);
        pendingDirectoryRequest.reject(new Error('cancelled'));
        pendingDirectoryRequest = null;
      }
    },
    async search(query, context) {
      const local = matchPeople(localPeople, query);
      context?.update(local);
      return await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pendingDirectoryRequest = null;
          const shown = new Set(local.map(person => person.id));
          const added = matchPeople(directoryPeople, query).filter(
            person => !shown.has(person.id),
          );
          resolve([...local, ...added]);
        }, 800);
        pendingDirectoryRequest = {timer, reject};
      });
    },
  };
}

const manyLocal: SearchableItem[] = Array.from({length: 12}, (_, index) => ({
  id: `local-${index}`,
  label: `Alex ${String.fromCharCode(65 + index)}. Local`,
}));
const manyServer: SearchableItem[] = Array.from({length: 8}, (_, index) => ({
  id: `server-${index}`,
  label: `Alex ${String.fromCharCode(77 + index)}. Server`,
}));
function delayedAppendSource(local: SearchableItem[]): SearchSource {
  let pending: {
    timer: ReturnType<typeof setTimeout>;
    reject: (reason: Error) => void;
  } | null = null;
  return {
    bootstrap: () => [],
    cancel() {
      if (pending != null) {
        clearTimeout(pending.timer);
        pending.reject(new Error('cancelled'));
        pending = null;
      }
    },
    async search(query, context) {
      const shown = matchPeople(local, query);
      context?.update(shown);
      return await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending = null;
          resolve([...shown, ...matchPeople(manyServer, query)]);
        }, 800);
        pending = {timer, reject};
      });
    },
  };
}
export const scrolledSource = () => delayedAppendSource(manyLocal);
export const shortListSource = () => delayedAppendSource(manyLocal.slice(0, 2));

