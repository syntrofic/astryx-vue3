// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Vue camelizes the runtime key of a declared kebab-case prop. */
export function getTestId(props: object): string | undefined {
  return (props as {readonly dataTestid?: string}).dataTestid;
}
