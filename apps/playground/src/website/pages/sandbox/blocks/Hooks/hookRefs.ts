import type {Ref} from 'vue';

/** Core wrappers expose their focusable DOM element through `el`. */
export function assignElement<T extends HTMLElement>(target: Ref<T | null>) {
  return (instance: unknown): void => {
    const exposed = instance as {el?: T | null} | null;
    target.value = exposed?.el ?? null;
  };
}
