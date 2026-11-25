// Copyright (c) Meta Platforms, Inc. and affiliates.

/** Keep preventDefault available to change callbacks for non-cancelable input events. */
export function textChangeEvent(event: Event): Event {
  if (event.cancelable) return event;
  let prevented = event.defaultPrevented;
  return new Proxy(event, {
    get(native, key) {
      if (key === 'defaultPrevented') return prevented;
      if (key === 'preventDefault') return () => {
        prevented = true;
        native.preventDefault();
      };
      const value = Reflect.get(native, key, native);
      return typeof value === 'function' ? value.bind(native) : value;
    },
  });
}
