// Copyright (c) Meta Platforms, Inc. and affiliates.

import {markRaw, shallowRef, type Component} from 'vue';

/** Toast registers its viewport when loaded, so Layer has no runtime dependency on it. */
export const registeredToastHost = shallowRef<Component | null>(null);

export function registerToastHost(host: Component): void {
  registeredToastHost.value = markRaw(host);
}
