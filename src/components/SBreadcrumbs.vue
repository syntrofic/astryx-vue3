<script setup lang="ts">
import SLink from './SLink.vue'
import type { BreadcrumbItem } from '../types'

withDefaults(defineProps<{ items: readonly BreadcrumbItem[]; label?: string }>(), { label: 'Breadcrumbs' })
</script>

<template>
  <nav class="sy-crumbs" :aria-label="label">
    <ol class="sy-crumbs__path">
      <li v-for="(item, index) in items" :key="item.id" class="sy-crumbs__item">
        <span v-if="index > 0" class="sy-crumbs__separator" aria-hidden="true">/</span>
        <SLink
          v-if="item.href && index < items.length - 1"
          :href="item.href"
          :disabled="item.disabled"
          class="sy-crumbs__label"
          :title="item.label"
        >{{ item.label }}</SLink>
        <span
          v-else
          class="sy-crumbs__label"
          :aria-current="index === items.length - 1 ? 'page' : undefined"
          :title="item.label"
        >{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>
