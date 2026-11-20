<script setup lang="ts">
import { computed } from 'vue'
import SAvatar from './SAvatar.vue'
import SMotionText from './SMotionText.vue'

export interface AvatarPerson {
  id: string | number
  name: string
  initials?: string
  src?: string
  tone?: 'sage' | 'blue' | 'neutral' | 'warm'
}

const props = withDefaults(defineProps<{
  items: readonly AvatarPerson[]
  label?: string
  size?: 'sm' | 'md' | 'lg'
  max?: number
  total?: number
  layout?: 'stack' | 'grid'
  seam?: 'cutout' | 'ring'
  overflowLabel?: (count: number) => string
}>(), { size: 'md', layout: 'stack', seam: 'cutout' })

const shown = computed(() => props.items.slice(0, Number.isFinite(props.max) ? Math.max(0, Math.floor(props.max!)) : props.items.length))
const total = computed(() => Math.max(props.items.length, Number.isFinite(props.total) ? Math.floor(props.total!) : 0))
const overflow = computed(() => total.value - shown.value.length)
const overflowName = computed(() => props.overflowLabel?.(overflow.value) ?? `${overflow.value} more people`)
</script>

<template>
  <div class="sy-avatar-group" :data-layout="layout" :data-size="size" :data-seam="seam" :role="label ? 'group' : undefined" :aria-label="label">
    <div v-for="person in shown" :key="person.id" class="sy-avatar-group__item">
      <slot name="avatar" :person="person" :size="size">
        <SAvatar :name="person.name" :initials="person.initials" :src="person.src" :size="size" :data-avatar-tone="person.tone ?? 'sage'" />
      </slot>
    </div>
    <div v-if="overflow > 0" class="sy-avatar-group__item">
      <slot name="count" :count="overflow" :size="size" :label="overflowName">
        <SAvatar class="sy-avatar-group__count" :alt="overflowName" :size="size">
          <SMotionText :value="`+${overflow}`" motion="roll" />
        </SAvatar>
      </slot>
    </div>
  </div>
</template>
