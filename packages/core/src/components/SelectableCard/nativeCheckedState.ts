// Copyright (c) Meta Platforms, Inc. and affiliates.

const controlledInputs = new WeakMap<HTMLInputElement, () => boolean>();

export function registerSelectableInput(input: HTMLInputElement, isSelected: () => boolean): () => void {
  controlledInputs.set(input, isSelected);
  return () => { controlledInputs.delete(input); };
}

function restore(input: HTMLInputElement): void {
  const selected = controlledInputs.get(input)?.();
  if (selected !== undefined && selected !== input.checked) input.checked = selected;
}

export function restoreSelectableInputs(input: HTMLInputElement): void {
  restore(input);
  if (input.type !== 'radio' || input.name === '') return;

  // A native radio click can also uncheck a peer without sending it a
  // change event. Only restore SelectableCards in the same browser group.
  const root = input.getRootNode() as Document | ShadowRoot;
  for (const peer of root.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
    if (peer !== input && peer.name === input.name && peer.form === input.form) restore(peer);
  }
}
