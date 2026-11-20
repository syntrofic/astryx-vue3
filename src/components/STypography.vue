<script setup lang="ts">
import { computed } from 'vue'

export type TypographyVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'body' | 'body-sm' | 'lead' | 'caption' | 'code' | 'prose'
type TextTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div' | 'small' | 'code' | 'strong' | 'em' | 'article' | 'section'

const props = withDefaults(defineProps<{
  as?: TextTag
  variant?: TypographyVariant
  tone?: 'default' | 'muted' | 'accent' | 'danger'
  align?: 'start' | 'center' | 'end'
  balance?: boolean
}>(), { variant: 'body', tone: 'default', align: 'start' })

const tagForVariant: Record<TypographyVariant, TextTag> = {
  h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4', h5: 'h5', h6: 'h6',
  body: 'p', 'body-sm': 'p', lead: 'p', caption: 'small', code: 'code', prose: 'div',
}
const tag = computed(() => props.as ?? tagForVariant[props.variant])
</script>

<template>
  <component
    :is="tag"
    class="sy-type"
    :data-variant="variant"
    :data-tone="tone"
    :data-align="align"
    :data-balance="balance || undefined"
  ><slot /></component>
</template>
