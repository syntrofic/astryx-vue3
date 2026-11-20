import type { InjectionKey } from 'vue'

export const disclosureGroup: InjectionKey<{
  isOpen: (value: string) => boolean
  setOpen: (value: string, open: boolean) => void
  isDisabled: () => boolean
}> = Symbol('Syntrofic disclosure group')
