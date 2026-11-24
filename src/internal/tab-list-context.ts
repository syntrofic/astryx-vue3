import type { InjectionKey, Ref } from 'vue'

export const tabListContextKey: InjectionKey<{
  value: Ref<string | undefined>
  isTabList: Ref<boolean>
  select: (value: string) => void
}> = Symbol('Syntrofic tab list')
