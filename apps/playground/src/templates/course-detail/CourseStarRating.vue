<script setup lang="ts">
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';

defineProps<{rating: number; count?: number}>();
</script>

<template>
  <HStack :gap="1" v-align="center">
    <span class="tpl-course-stars" aria-hidden="true">
      <span v-for="star in 5" :key="star">{{ star <= Math.round(rating) ? '★' : '☆' }}</span>
    </span>
    <VisuallyHidden>{{ 'Rated ' + rating + ' out of 5' }}</VisuallyHidden>
    <Text v-if="count !== undefined" type="body" color="secondary" aria-hidden="true">
      {{ rating }} ({{ count.toLocaleString('en-US') }})
    </Text>
    <VisuallyHidden v-if="count !== undefined">{{ count.toLocaleString('en-US') + ' ratings' }}</VisuallyHidden>
  </HStack>
</template>

<style scoped>
.tpl-course-stars {display: inline-flex; gap: 3px; white-space: nowrap;}
</style>
