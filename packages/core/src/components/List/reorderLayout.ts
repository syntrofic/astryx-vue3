// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx Core 0.7.23 List/ListReorderHandle.tsx, with class bindings for Vue.
import '../../composables/containerReveal.css';
import type {ReorderHandleOptions} from '../../reorderable';
import type {ListDensity, ListEdge} from './List.types';
import {cx} from '../../utils';

export interface ReorderListFacts {
  readonly edge: ListEdge;
  readonly density: ListDensity;
  readonly handle: ReorderHandleOptions | undefined;
  readonly hasMarkers: boolean;
}

export interface ReorderRowFacts {
  readonly edge: ListEdge;
  readonly handle: ReorderHandleOptions | undefined;
  readonly hasHandle: boolean;
  readonly hasMarker: boolean;
  readonly hasEndContent: boolean;
}

export interface ReorderRowLayout {
  readonly placement: 'start' | 'end';
  readonly isAlwaysVisible: boolean;
  readonly isInRow: boolean;
  readonly isInEndSlot: boolean;
  readonly rowStyle: {class: string; 'data-astryx-reorder-scope-row': ''};
}

export function reorderRowLayout({
  edge, handle, hasHandle, hasMarker, hasEndContent,
}: ReorderRowFacts): ReorderRowLayout {
  const atStart = handle?.placement === 'start';
  const isAlwaysVisible = handle?.revealBehavior !== 'adaptive';
  const afterMarker = atStart && hasMarker;
  return {
    placement: atStart ? 'start' : 'end',
    isAlwaysVisible,
    isInRow: afterMarker || edge === 'outset' || edge === 'bleed',
    isInEndSlot: !atStart && isAlwaysVisible && hasEndContent,
    rowStyle: {
      'data-astryx-reorder-scope-row': '',
      class: cx(
        hasHandle && !isAlwaysVisible && 'astryx-container-reveal',
        !hasHandle && atStart && (afterMarker ? 'astryx-list-item--grip-after-marker' : 'astryx-list-item--grip-space'),
      ),
    },
  };
}

export function reorderListLayout({edge, density, handle, hasMarkers}: ReorderListFacts): {class: string} {
  const atStart = handle?.placement === 'start';
  const hangs = handle?.revealBehavior === 'adaptive' && edge !== 'outset' && edge !== 'bleed' &&
    !(atStart && hasMarkers);
  return {class: cx(
    'astryx-list--grips',
    edge === 'bleed' && 'astryx-list--grip-bleed',
    hangs && (atStart ? 'astryx-list--grip-start' : 'astryx-list--grip-end'),
    hangs && edge === 'flush' && 'astryx-list--grip-flush',
    hangs && density === 'spacious' && 'astryx-list--grip-spacious',
  )};
}
