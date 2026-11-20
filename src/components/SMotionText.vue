<script setup lang="ts">
import { computed, watch } from 'vue'

const props = withDefaults(defineProps<{
  value: string
  motion?: 'reveal' | 'roll'
  announce?: boolean
}>(), { motion: 'reveal' })

const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : undefined
const versions: number[] = []
let previous: string[] = []
let sequence = 0

function readCharacters(value: string) {
  return segmenter
    ? Array.from(segmenter.segment(value), part => part.segment)
    : Array.from(value)
}

const characters = computed(() => readCharacters(props.value))
const placeKeys = computed(() => characters.value.map((character, index) => ({
  character,
  key: versions[index] ?? 0,
  motion: props.motion === 'roll' && /^\p{Decimal_Number}$/u.test(character) ? 'roll' : 'reveal',
})))

watch(characters, next => {
  for (const [index, character] of next.entries()) {
    if (character !== previous[index]) versions[index] = ++sequence
  }
  previous = next
}, { immediate: true, flush: 'sync' })
</script>

<template>
  <span class="sy-motion-text">
    <span class="sy-visually-hidden" :aria-live="announce ? 'polite' : undefined">{{ value }}</span>
    <span class="sy-motion-text__visual" aria-hidden="true">
      <span
        v-for="({ character, key, motion: animation }, index) in placeKeys"
        :key="index"
        class="sy-motion-text__place"
        :data-motion="animation"
      >
        <Transition name="sy-character">
          <span :key="key" class="sy-motion-text__glyph">{{ character }}</span>
        </Transition>
      </span>
    </span>
  </span>
</template>
