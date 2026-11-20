<script setup lang="ts">
import { inject, onMounted, ref, watch } from 'vue'
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui'
import { dialogContainer } from '../internal/dialog-container'
import type { EmojiCategory, EmojiChoice, EmojiLocale, EmojiTone } from '../internal/emoji-data'
import SButton from './SButton.vue'
import SEmojiPickerPanel from './SEmojiPickerPanel.vue'

const props = withDefaults(defineProps<{
  inline?: boolean
  size?: 'sm' | 'md' | 'lg'
  locale?: EmojiLocale
  label?: string
  categories?: readonly EmojiCategory[]
  storageKey?: string
  disabled?: boolean
}>(), { size: 'md', locale: 'en' })
defineSlots<{ trigger(): unknown }>()
const emit = defineEmits<{ select: [choice: EmojiChoice] }>()
const open = defineModel<boolean>('open', { default: false })
const recent = defineModel<string[]>('recent', { default: () => [] })
const tone = defineModel<EmojiTone>('tone', { default: 0 })
const theme = ref<string>()
const container = inject(dialogContainer, null)
let storageReady = false

onMounted(() => {
  watch(() => props.storageKey, key => {
    storageReady = false
    if (!key) return
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (Array.isArray(saved) && saved.every(entry => typeof entry === 'string') && saved.length) {
        recent.value = saved.slice(0, 24)
      }
      storageReady = true
    } catch {
      // Recents remain available for this session if storage is blocked.
    }
  }, { immediate: true })
})

function select(choice: EmojiChoice) {
  const next = [choice.glyph, ...recent.value.filter(glyph => glyph !== choice.glyph)].slice(0, 24)
  recent.value = next
  if (storageReady && props.storageKey) {
    try { localStorage.setItem(props.storageKey, JSON.stringify(next)) } catch { /* Keep in-memory recents. */ }
  }
  emit('select', choice)
  if (!props.inline) open.value = false
}

function inheritTheme(event: Event) {
  theme.value = (event.currentTarget as HTMLElement).closest('[data-sy-theme]')?.getAttribute('data-sy-theme') ?? undefined
}
</script>

<template>
  <SEmojiPickerPanel v-if="inline" :locale="locale" :size="size" :categories="categories" :recent="recent" :tone="tone"
    @select="select" @tone="tone = $event" />
  <PopoverRoot v-else :open="open" @update:open="open = $event">
    <PopoverTrigger as-child :disabled="disabled" @focus="inheritTheme" @pointerdown="inheritTheme">
      <slot name="trigger">
        <SButton variant="secondary" :size="size" :disabled="disabled">{{ label ?? (locale === 'zh' ? '添加表情' : 'Add emoji') }}</SButton>
      </slot>
    </PopoverTrigger>
    <PopoverPortal :to="container ?? 'body'">
      <PopoverContent class="sy-floating-panel sy-emoji-picker-popover" :data-size="size" :data-sy-theme="theme"
        align="start" :side-offset="6" :collision-padding="10"
        :aria-label="label ?? (locale === 'zh' ? '添加表情' : 'Add emoji')">
        <SEmojiPickerPanel :locale="locale" :size="size" :categories="categories" :recent="recent" :tone="tone"
          autofocus @select="select" @tone="tone = $event" />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
