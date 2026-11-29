<script setup lang="ts">
import {Badge} from '@syntrofic/core/Badge';
import {statusLabel, statusVariant} from './shared';

defineProps<{value?: string}>();
</script>

<template>
  <Badge :variant="statusVariant(value ?? '')" :label="statusLabel(value ?? '')" />
</template>
