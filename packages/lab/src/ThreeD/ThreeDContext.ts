// Copyright (c) Meta Platforms, Inc. and affiliates.
import {inject, type InjectionKey} from 'vue';
import type {ThreeDContext} from './types';

export const threeDKey: InjectionKey<ThreeDContext> = Symbol.for('@syntrofic/lab/three-d-context/v1');
export function use3D(): ThreeDContext {
  const ctx = inject(threeDKey);
  if (!ctx) throw new Error('3D components must be used inside <ThreeDChart>');
  return ctx;
}
