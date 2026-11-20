<script setup lang="ts">
import { ListboxItem } from 'reka-ui'
defineProps<{ value: string; disabled?: boolean; label?: string }>()
</script>

<template>
  <ListboxItem :value="value" :disabled="disabled" class="sy-collection__option" :aria-label="label">
    <span><slot>{{ label }}</slot></span>
    <span class="sy-collection__mark" aria-hidden="true"></span>
  </ListboxItem>
</template>
