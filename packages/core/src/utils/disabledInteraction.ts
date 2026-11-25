// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Keep only focus and blur handlers when an aria-disabled control stays focusable. */
export function withholdCallerHandlers<P extends object>(props: P, disabled: boolean): P {
  if (!disabled) return props;
  return Object.fromEntries(Object.entries(props).filter(([name]) =>
    !/^on[A-Z]/.test(name) || /^on(Focus|Blur)/.test(name),
  )) as P;
}
