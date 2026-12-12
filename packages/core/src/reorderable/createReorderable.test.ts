// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it, vi} from 'vitest';
import {
  adaptReorderable,
  attachReorderable,
  createReorderable,
  optionsForReorderable,
  reorderableOptions,
} from './createReorderable';
import {
  REORDER_ENGINE,
  type ReorderableInternals,
} from '../components/List/listReorderContext';

function internalsOf(value: object): ReorderableInternals {
  return value as unknown as ReorderableInternals;
}

describe('createReorderable cross-copy identity', () => {
  it('carries its options and engine directly on the object under the shared realm key', () => {
    const options = {onReorder: vi.fn()};
    const reorderable = createReorderable(options);
    const internals = internalsOf(reorderable);

    expect(REORDER_ENGINE.description).toBe('@astryxdesign/core/list/reorder-engine/v1');
    expect(Object.getOwnPropertySymbols(reorderable)).toContain(REORDER_ENGINE);
    expect(internals.options).toBe(options);
    expect(internals[REORDER_ENGINE]).toBeTypeOf('object');
    expect(optionsForReorderable(reorderable)).toBe(options);
    expect(reorderableOptions(reorderable)).toBe(options);
  });

  it('registers attachments through the carried engine and unregisters them', () => {
    const reorderable = createReorderable({onReorder: vi.fn()});
    const binding = {start: vi.fn(() => true)};
    const detach = attachReorderable(reorderable, binding);

    reorderable.start('alpha');
    expect(binding.start).toHaveBeenCalledTimes(1);
    expect(binding.start).toHaveBeenCalledWith('alpha');

    detach();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      reorderable.start('beta');
      expect(binding.start).toHaveBeenCalledTimes(1);
    } finally {
      warn.mockRestore();
    }
  });

  it('adaptReorderable copies the carried engine and starts the owner session through startedBy', () => {
    const owner = createReorderable({onReorder: vi.fn()});
    const ownerInternals = internalsOf(owner);
    const adaptedOptions = {onReorder: vi.fn(), isReorderable: () => true};
    const adapted = adaptReorderable(owner, adaptedOptions);
    const adaptedInternals = internalsOf(adapted);

    expect(adaptedInternals[REORDER_ENGINE]).toBe(ownerInternals[REORDER_ENGINE]);
    expect(adaptedInternals.options.onReorder).toBe(adaptedOptions.onReorder);
    expect(adaptedInternals.options.isReorderable).toBe(adaptedOptions.isReorderable);
    expect(adaptedInternals.options.startedBy).toBe(ownerInternals.options);

    const binding = {start: vi.fn(() => true)};
    const detach = attachReorderable(adapted, binding);
    try {
      owner.start('alpha');
      expect(binding.start).toHaveBeenCalledWith('alpha');
      adapted.start('beta');
      expect(binding.start).toHaveBeenCalledWith('beta');
      expect(binding.start).toHaveBeenCalledTimes(2);
    } finally {
      detach();
    }
  });

  it('a second adapter preserves the original owner in startedBy', () => {
    const owner = createReorderable({onReorder: vi.fn(), handle: {placement: 'start', revealBehavior: 'adaptive'}});
    const first = adaptReorderable(owner, {onReorder: vi.fn()});
    const second = adaptReorderable(first, {onReorder: vi.fn()});

    expect(internalsOf(second).options.startedBy).toBe(internalsOf(owner).options);
    expect(reorderableOptions(second).handle).toBe(reorderableOptions(owner).handle);
    const override = adaptReorderable(second, {onReorder: vi.fn(), handle: {placement: 'end'}});
    expect(reorderableOptions(override).handle).toEqual({placement: 'end'});
    expect(reorderableOptions(owner).handle).toEqual({placement: 'start', revealBehavior: 'adaptive'});
  });
});
