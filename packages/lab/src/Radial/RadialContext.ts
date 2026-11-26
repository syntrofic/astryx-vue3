// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, inject, provide, type ComputedRef, type InjectionKey} from 'vue';
import type {RadialContext} from './types';

type InternalContext = RadialContext & {interactive: boolean};
const key: InjectionKey<InternalContext> = Symbol.for('@syntrofic/lab/radial-context/v1');

export function provideRadial(context: ComputedRef<InternalContext>) {
  provide(key, {
    get cx() { return context.value.cx; },
    get cy() { return context.value.cy; },
    get radius() { return context.value.radius; },
    get innerRadius() { return context.value.innerRadius; },
    get data() { return context.value.data; },
    get mode() { return context.value.mode; },
    get axes() { return context.value.axes; },
    get angleByAxis() { return context.value.angleByAxis; },
    get radiusScale() { return context.value.radiusScale; },
    get axisDomains() { return context.value.axisDomains; },
    get slices() { return context.value.slices; },
    get interactive() { return context.value.interactive; },
  });
}

export function useRadial(): RadialContext {
  const value = inject(key);
  if (!value) throw new Error('Radial components must be used inside <RadialChart>');
  return value;
}

export function useRadialInteractive(): ComputedRef<boolean> {
  const value = inject(key);
  return computed(() => value?.interactive ?? false);
}
