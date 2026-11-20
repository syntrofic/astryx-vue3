<script setup lang="ts">
import { computed } from 'vue'
import SButton from './SButton.vue'
import SMotionText from './SMotionText.vue'

const props = withDefaults(defineProps<{
  total: number
  defaultPage?: number
  label?: string
  previousLabel?: string
  nextLabel?: string
  pageLabel?: (page: number) => string
  jumpLabel?: (page: number) => string
  locale?: string
}>(), {
  defaultPage: 1,
  label: 'Pagination',
  previousLabel: 'Previous',
  nextLabel: 'Next',
  pageLabel: (page: number) => `Page ${page}`,
  jumpLabel: (page: number) => `Jump to page ${page}`,
})
const model = defineModel<number>()
const total = computed(() => Math.max(1, Number.isFinite(props.total) ? Math.trunc(props.total) : 1))
const page = computed(() => {
  const requested = model.value ?? props.defaultPage
  return Math.min(total.value, Math.max(1, Number.isFinite(requested) ? Math.trunc(requested) : 1))
})
const format = computed(() => new Intl.NumberFormat(props.locale))
const items = computed(() => {
  const last = total.value
  const current = page.value
  if (last <= 7) return Array.from({ length: last }, (_, index) => ({ target: index + 1, gap: false }))

  const start = Math.min(last - 4, Math.max(2, current - 1))
  const middle = current <= 4 ? [2, 3, 4, 5] : current >= last - 3 ? [last - 4, last - 3, last - 2, last - 1] : [start, start + 1, start + 2]
  const slots = [1, ...middle, last]
  const result = []
  for (const [index, number] of slots.entries()) {
    const previous = slots[index - 1]
    if (previous !== undefined && number > previous + 1) {
      result.push({ gap: true, target: Math.floor((previous + number) / 2) })
    }
    result.push({ gap: false, target: number })
  }
  return result
})

function go(target: number) {
  if (target >= 1 && target <= total.value && target !== page.value) model.value = target
}
</script>

<template>
  <nav class="sy-pagination" :aria-label="label">
    <SButton
      size="sm"
      variant="secondary"
      class="sy-pagination__previous"
      :aria-disabled="page === 1 || undefined"
      @click="go(page - 1)"
    >{{ previousLabel }}</SButton>
    <div class="sy-pagination__numbers" :style="{ '--sy-page-width': `max(34px, calc(${format.format(total).length}ch + 12px))` }">
      <SButton
        v-for="(item, i) in items"
        :key="i"
        size="sm"
        :variant="!item.gap && item.target === page ? 'primary' : 'ghost'"
        class="sy-pagination__page"
        :aria-label="item.gap ? jumpLabel(item.target) : pageLabel(item.target)"
        :aria-current="!item.gap && item.target === page ? 'page' : undefined"
        @click="go(item.target)"
      ><SMotionText :value="item.gap ? '…' : format.format(item.target)" motion="roll" /></SButton>
    </div>
    <SButton
      size="sm"
      variant="secondary"
      class="sy-pagination__next"
      :aria-disabled="page === total || undefined"
      @click="go(page + 1)"
    >{{ nextLabel }}</SButton>
  </nav>
</template>
