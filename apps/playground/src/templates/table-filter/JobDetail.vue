<script setup lang="ts">
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {formatMoney, formatScheduled, NEXT_ACTION, PRIORITY_META, STATUS_META, type ServiceJob} from './jobData';

defineProps<{item: ServiceJob}>();
defineEmits<{close: []}>();
</script>

<template>
      <VStack :gap="3" class="job-detail">
        <HStack :gap="2" v-align="center">
          <Heading :level="2" class="job-detail-heading">{{ item.summary }}</Heading>
          <Button label="Close details" size="sm" variant="ghost" @click="$emit('close')" />
        </HStack>
        <Badge :variant="STATUS_META[item.status].badge">{{ STATUS_META[item.status].label }}</Badge>
        <Text>{{ item.id }} · {{ item.customer }}</Text>
        <Text>{{ item.address }}</Text>
        <Text>{{ item.equipment }}</Text>
        <Text>{{ item.technician }} · {{ formatScheduled(item.scheduledAt) }}</Text>
        <Text>{{ formatMoney(item.quoted) }} · {{ PRIORITY_META[item.priority].label }}</Text>
        <Text>{{ NEXT_ACTION[item.status] }}</Text>
      </VStack>
</template>

<style scoped>
.job-detail { padding: var(--spacing-4, 16px); }
.job-detail-heading { flex: 1; }
</style>
