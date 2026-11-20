<script setup lang="ts">
defineProps<{ title?: string; description?: string }>()
</script>

<template>
  <div class="sy-empty-state">
    <strong v-if="title || $slots.title"><slot name="title">{{ title }}</slot></strong>
    <p v-if="description || $slots.default"><slot>{{ description }}</slot></p>
    <div v-if="$slots.actions" class="sy-empty-state__actions"><slot name="actions" /></div>
  </div>
</template>
