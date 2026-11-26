import {inject, provide, type InjectionKey} from 'vue';
import {realmValue, sharedKey} from './sharedRealm';

export interface SharedContext<T> {
  readonly key: InjectionKey<T>;
  readonly provide: (value: T) => void;
  readonly inject: () => T;
}

export function createSharedContext<T>(name: string, version: number, defaultValue: T): SharedContext<T> {
  const contexts = realmValue(
    sharedKey(`vue-context/${name}`, version),
    () => new WeakMap<typeof provide, SharedContext<unknown>>(),
    value => value instanceof WeakMap,
  );
  const existing = contexts.get(provide);
  if (existing) return existing as SharedContext<T>;

  const key: InjectionKey<T> = Symbol(name);
  const context: SharedContext<T> = {
    key,
    provide: value => provide(key, value),
    inject: () => inject(key, defaultValue),
  };
  contexts.set(provide, context as SharedContext<unknown>);
  return context;
}
