// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {SearchableItem, SearchSource} from '@syntrofic/core/Typeahead';

export const users: SearchableItem[] = [
  {id: '1', label: 'Alice Johnson'},
  {id: '2', label: 'Bob Smith'},
  {id: '3', label: 'Charlie Brown'},
  {id: '4', label: 'Diana Prince'},
  {id: '5', label: 'Eve Williams'},
  {id: '6', label: 'Frank Miller'},
  {id: '7', label: 'Grace Lee'},
  {id: '8', label: 'Henry Davis'},
];

export const userSource: SearchSource = {
  search: (query: string) =>
    users.filter(u => u.label.toLowerCase().includes(query.toLowerCase())),
  bootstrap: () => users.slice(0, 5),
};

/**
 * A remote source, near enough — the busy state only exists between the
 * keystroke and the response, so a synchronous source never shows it.
 */
export const slowUserSource: SearchSource = {
  search: (query: string) =>
    new Promise(resolve => {
      setTimeout(
        () =>
          resolve(
            users.filter(u =>
              u.label.toLowerCase().includes(query.toLowerCase()),
            ),
          ),
        1200,
      );
    }),
  bootstrap: () =>
    new Promise(resolve => setTimeout(() => resolve(users.slice(0, 5)), 1200)),
};

export const sheetTags: SearchableItem[] = Array.from({length: 1000}, (_, index) => {
  const number = index + 1;
  return {
    id: `tag-${number}`,
    label:
      number === 1
        ? 'Design'
        : number === 2
          ? 'Eng'
          : `Tag ${String(number).padStart(2, '0')}`,
  };
});

export const sheetTagSource: SearchSource = {
  search: (query: string) =>
    sheetTags.filter(tag =>
      tag.label.toLowerCase().includes(query.toLowerCase()),
    ),
  bootstrap: () => sheetTags,
};

export const emptySource: SearchSource = {search: () => [], bootstrap: () => []};
export const longToken: SearchableItem = {id: 'long', label: 'Status: is In Progress, Blocked, or Waiting for Review'};
