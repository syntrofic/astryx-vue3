<script setup lang="ts">
import { computed } from 'vue'

export interface KeyboardKey {
  text: string
  label?: string
}

const named = {
  command: { text: '⌘', label: 'Command' }, shift: { text: '⇧', label: 'Shift' },
  control: { text: 'Ctrl', label: 'Control' }, ctrl: { text: 'Ctrl', label: 'Control' },
  option: { text: '⌥', label: 'Option' }, alt: { text: 'Alt', label: 'Alt' },
  win: { text: 'Win', label: 'Windows' }, enter: { text: '↵', label: 'Enter' },
  escape: { text: 'Esc', label: 'Escape' }, delete: { text: 'Del', label: 'Delete' },
  tab: { text: 'Tab', label: 'Tab' }, space: { text: 'Space', label: 'Space' },
  capslock: { text: 'Caps', label: 'Caps Lock' }, help: { text: 'Help', label: 'Help' },
  home: { text: 'Home', label: 'Home' }, end: { text: 'End', label: 'End' },
  pageup: { text: 'PgUp', label: 'Page Up' }, pagedown: { text: 'PgDn', label: 'Page Down' },
  left: { text: '←', label: 'Left Arrow' }, right: { text: '→', label: 'Right Arrow' },
  up: { text: '↑', label: 'Up Arrow' }, down: { text: '↓', label: 'Down Arrow' },
  fn: { text: 'Fn', label: 'Function' },
} satisfies Record<string, KeyboardKey>

const props = withDefaults(defineProps<{
  keys?: readonly (string | KeyboardKey)[]
  label?: string
  variant?: 'default' | 'light'
  separator?: string
}>(), { variant: 'default', separator: '+' })

const keys = computed(() => (props.keys ?? []).map((key): KeyboardKey => {
  if (typeof key !== 'string') return key
  const identifier = key.toLowerCase()
  return Object.hasOwn(named, identifier) ? named[identifier as keyof typeof named] : { text: key }
}))
const accessible = computed(() => props.label ?? keys.value.map(key => key.label ?? key.text).join(' + '))
</script>

<template>
  <kbd class="sy-kbd" :data-variant="variant">
    <template v-if="keys.length">
      <span class="sy-visually-hidden">{{ accessible }}</span>
      <span class="sy-kbd__keys" aria-hidden="true" dir="ltr">
        <template v-for="(key, index) in keys" :key="index">
          <span v-if="index && separator" class="sy-kbd__join">{{ separator }}</span>
          <abbr v-if="key.label && key.label !== key.text" class="sy-kbd__key" :title="key.label">{{ key.text }}</abbr>
          <span v-else class="sy-kbd__key">{{ key.text }}</span>
        </template>
      </span>
    </template>
    <slot v-else />
  </kbd>
</template>
