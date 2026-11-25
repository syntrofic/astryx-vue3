// Copyright (c) Meta Platforms, Inc. and affiliates.
import {toRaw} from 'vue';
import {devWarn} from '../composables/devWarning';

export type ReorderKey = string | number;

export interface ReorderMove<TKey extends ReorderKey = ReorderKey, TTo = number> {
  readonly key: TKey;
  readonly to: TTo;
}

export interface ReorderableOptions<TKey extends ReorderKey = ReorderKey, TTo = number> {
  onReorder: (move: ReorderMove<TKey, TTo>) => void;
  isReorderable?: (key: TKey) => boolean;
}

declare const reorderableBrand: unique symbol;

export interface Reorderable<TKey extends ReorderKey = ReorderKey, TTo = number> {
  readonly [reorderableBrand]: {readonly key: TKey; readonly to: TTo};
  /** Enter the latest attached collection's keyboard reorder mode. */
  start(key: TKey): void;
}

interface ReorderBinding {
  start(key: ReorderKey): boolean;
}

const internals = new WeakMap<object, {
  options: ReorderableOptions<ReorderKey, unknown>;
  bindings: Set<ReorderBinding>;
}>();

function reorderableInternals(handle: object) {
  return internals.get(toRaw(handle));
}

/** Create the handle carried by a collection's reorderable prop. */
export function createReorderable<TKey extends ReorderKey = ReorderKey, TTo = number>(
  options: ReorderableOptions<TKey, TTo>,
): Reorderable<TKey, TTo> {
  const bindings = new Set<ReorderBinding>();
  const handle = {
    start(key: TKey) {
      const latest = Array.from(bindings).at(-1);
      if (!latest?.start(key)) {
        devWarn('createReorderable', `Item "${key}" cannot start reordering in the attached collection.`);
      }
    },
  };
  internals.set(handle, {
    options: options as unknown as ReorderableOptions<ReorderKey, unknown>,
    bindings,
  });
  return handle as Reorderable<TKey, TTo>;
}

export function attachReorderable(reorderable: Reorderable, binding: ReorderBinding): () => void {
  const bindings = reorderableInternals(reorderable)?.bindings;
  bindings?.add(binding);
  return () => { bindings?.delete(binding); };
}

export function optionsForReorderable(reorderable: Reorderable | undefined): ReorderableOptions | undefined {
  return reorderable == null ? undefined : reorderableInternals(reorderable)?.options as ReorderableOptions | undefined;
}

export function reorderableOptions<TKey extends ReorderKey, TTo>(
  reorderable: Reorderable<TKey, TTo>,
): ReorderableOptions<TKey, TTo> {
  return reorderableInternals(reorderable)!.options as unknown as ReorderableOptions<TKey, TTo>;
}

export function adaptReorderable<TKey extends ReorderKey, TTo>(
  reorderable: Reorderable<TKey, TTo>,
  options: ReorderableOptions<TKey, TTo>,
): Reorderable<TKey, TTo> {
  const adapted = {start: (key: TKey) => reorderable.start(key)};
  internals.set(adapted, {
    options: options as unknown as ReorderableOptions<ReorderKey, unknown>,
    bindings: reorderableInternals(reorderable)!.bindings,
  });
  return adapted as Reorderable<TKey, TTo>;
}
