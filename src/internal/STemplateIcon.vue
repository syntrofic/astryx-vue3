<script setup lang="ts">
import { computed } from 'vue'
import type { AstryxIconNode } from '../icons/astryx'

interface IconPack { size: number; stroke: number; aliases?: Record<string, string>; icons: Record<string, AstryxIconNode[]> }

const props = defineProps<{ name: string; viewBox?: string }>()
const modules = import.meta.glob<IconPack>('../icons/template-*.json', { import: 'default', eager: true })
const drawing = computed(() => {
  const [first, icon] = props.name.split(':')
  const kind = icon ? first : 'outline'
  const pack = modules['../icons/template-' + kind + '.json']
  const key = icon ?? first
  if (!pack) return
  const original = Object.hasOwn(pack.icons, key) ? key : pack.aliases?.[key]
  if (!original || !Object.hasOwn(pack.icons, original)) return
  return { viewBox: '0 0 ' + pack.size + ' ' + pack.size, stroke: pack.stroke, nodes: pack.icons[original] }
})
</script>

<template>
  <svg :viewBox="viewBox ?? drawing?.viewBox ?? '0 0 24 24'" :fill="drawing?.stroke ? 'none' : 'currentColor'"
    :stroke="drawing?.stroke ? 'currentColor' : undefined" :stroke-width="drawing?.stroke || undefined"
    stroke-linecap="round" stroke-linejoin="round">
    <component v-for="([tag, attributes], index) in drawing?.nodes" :key="index" :is="tag" v-bind="attributes" />
  </svg>
</template>
