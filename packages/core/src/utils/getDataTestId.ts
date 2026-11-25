// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Vue normalizes the declared HTML prop name before passing it to setup. */
export function getDataTestId(props: {readonly 'data-testid'?: string}): string | undefined {
  return (props as typeof props & {readonly dataTestid?: string}).dataTestid ?? props['data-testid'];
}
