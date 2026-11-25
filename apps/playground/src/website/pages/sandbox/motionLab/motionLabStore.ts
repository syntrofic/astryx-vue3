// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).
import {computed, inject, provide, ref, shallowRef, watchEffect, type InjectionKey} from 'vue';
import {ALL_TUNABLE_TOKENS, CURRENT_EASE, DEFAULT_TOKEN_VALUES, SPRINGS} from './motionTokens';

export type ReducedMotionMode = 'off' | 'degrade' | 'delete';
export type CompareMode = 'both' | 'before' | 'after';
type SpringValue = {duration: number; bounce: number};

const defaultSprings = Object.fromEntries(SPRINGS.map(({name, duration, bounce}) => [name, {duration, bounce}]));
const context: InjectionKey<ReturnType<typeof createMotionLabStore>> = Symbol('MotionLab');

export function parseMs(value: string): number {
  const trimmed = value.trim();
  const parsed = Number.parseFloat(trimmed);
  if (!Number.isFinite(parsed)) return 0;
  return trimmed.endsWith('s') && !trimmed.endsWith('ms') ? parsed * 1000 : parsed;
}

function createMotionLabStore() {
  const tokens = shallowRef<Readonly<Record<string, string>>>({...DEFAULT_TOKEN_VALUES});
  const springs = shallowRef<Readonly<Record<string, SpringValue>>>(defaultSprings);
  const speed = ref(1);
  const reducedMotion = ref<ReducedMotionMode>('off');
  const compare = ref<CompareMode>('both');
  const isLooping = ref(true);
  const replayNonce = ref(0);
  const scope = shallowRef<HTMLElement | null>(null);

  const dirtyTokens = computed(() => ALL_TUNABLE_TOKENS.filter(name => tokens.value[name] !== DEFAULT_TOKEN_VALUES[name]));
  function rawToken(name: string): string {
    return name === '--ease-standard-today' ? CURRENT_EASE.value : tokens.value[name] ?? DEFAULT_TOKEN_VALUES[name] ?? '';
  }
  function scaledMs(name: string): number {
    return parseMs(rawToken(name)) * speed.value;
  }
  function setToken(name: string, value: string): void {
    if (tokens.value[name] !== value) tokens.value = {...tokens.value, [name]: value};
  }
  function setSpring(name: string, next: SpringValue): void {
    springs.value = {...springs.value, [name]: {...next}};
  }
  function reset(): void {
    tokens.value = {...DEFAULT_TOKEN_VALUES};
    springs.value = defaultSprings;
    speed.value = 1;
    reducedMotion.value = 'off';
    compare.value = 'both';
  }

  watchEffect(() => {
    const element = scope.value;
    if (!element) return;
    const moves = reducedMotion.value === 'off' ? '1' : '0';
    const collapse = reducedMotion.value === 'delete';
    const multiplier = speed.value;
    for (const [name, value] of Object.entries(tokens.value)) {
      element.style.setProperty(name, value);
      if (/^--(?:duration|stagger)-/.test(name)) {
        element.style.setProperty(name.replace(/^--/, '--lab-'), collapse ? '0ms' : `${parseMs(value) * multiplier}ms`);
      }
    }
    element.style.setProperty('--lab-translate', moves);
    element.style.setProperty('--lab-scale', moves);
    element.style.setProperty('--lab-speed', String(multiplier));
    element.style.setProperty('--ease-standard-today', CURRENT_EASE.value);
  }, {flush: 'post'});

  return {
    scope, tokens, springs, speed, reducedMotion, compare, isLooping, dirtyTokens, replayNonce,
    setToken, setSpring, rawToken, scaledMs, reset,
    setSpeed(value: number) { speed.value = value; },
    setReducedMotion(mode: ReducedMotionMode) { reducedMotion.value = mode; },
    setCompare(mode: CompareMode) { compare.value = mode; },
    setLooping(value: boolean) { isLooping.value = value; },
    replay() { replayNonce.value++; },
  };
}

export function provideMotionLab() {
  const store = createMotionLabStore();
  provide(context, store);
  return store;
}

export function useMotionLab() {
  const store = inject(context);
  if (!store) throw new Error('Motion Lab controls require the Motion Lab shell.');
  return store;
}
