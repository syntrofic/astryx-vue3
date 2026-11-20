import { computed, inject, useTemplateRef, type InjectionKey, type Ref } from 'vue'
import { onFormReset } from './form-reset'

type ChoiceKind = 'checkbox' | 'switch'

export interface ChoiceGroupContext {
  value: Ref<readonly string[]>
  initial: readonly string[]
  name: Ref<string | undefined>
}

export interface RadioGroupContext {
  value: Ref<string | undefined>
  initial: string | undefined
  name: Ref<string>
  required: Ref<boolean>
}

export const radioGroup: InjectionKey<RadioGroupContext> = Symbol('Syntrofic radio group')
export const checkboxGroup: InjectionKey<ChoiceGroupContext> = Symbol('Syntrofic checkbox group')
export const switchGroup: InjectionKey<ChoiceGroupContext> = Symbol('Syntrofic switch group')

export function useChoice(
  kind: ChoiceKind,
  props: { value?: string | number; name?: string },
  model: Ref<boolean | undefined>,
) {
  const group = inject(kind === 'checkbox' ? checkboxGroup : switchGroup, null)
  const input = useTemplateRef<HTMLInputElement>('input')
  const initial = Boolean(model.value)
  const key = computed(() => props.value === undefined ? undefined : String(props.value))
  const name = computed(() => props.name ?? group?.name.value)
  const checked = computed({
    get: () => group && key.value !== undefined ? group.value.value.includes(key.value) : Boolean(model.value),
    set(value: boolean) {
      if (!group || key.value === undefined) {
        model.value = value
        return
      }

      const next = new Set(group.value.value)
      if (value) next.add(key.value)
      else next.delete(key.value)
      group.value.value = [...next]
    },
  })
  const defaultChecked = computed(() => group && key.value !== undefined ? group.initial.includes(key.value) : initial)
  onFormReset(() => input.value, () => {
    if (!group || key.value === undefined) model.value = initial
  })
  return { input, name, checked, defaultChecked }
}
