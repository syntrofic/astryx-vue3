<script setup lang="ts">
import {computed} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup} from '@syntrofic/core/AvatarGroup';
import {Badge} from '@syntrofic/core/Badge';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Link} from '@syntrofic/core/Link';
import {MetadataList, MetadataListItem} from '@syntrofic/core/MetadataList';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {ASSIGNEE_OPTIONS, LINKED_ITEMS, PRIORITY_OPTIONS, STATUS_OPTIONS, WATCHERS, type WorkItemFields} from './data';

const props = defineProps<{fields: WorkItemFields}>();
const status = computed(() => STATUS_OPTIONS.find(option => option.value === props.fields.status) ?? STATUS_OPTIONS[0]);
const priority = computed(() => PRIORITY_OPTIONS.find(option => option.value === props.fields.priority) ?? PRIORITY_OPTIONS[3]);
const assignee = computed(() => ASSIGNEE_OPTIONS.find(option => option.value === props.fields.assignee)?.label ?? 'Unassigned');
</script>

<template>
  <VStack :gap="10">
    <VStack :gap="4">
      <Heading :level="3">Details</Heading>
      <MetadataList>
        <MetadataListItem label="Status">
          <HStack :gap="2" v-align="center"><StatusDot :variant="status.status" :label="status.label" /><Text type="body">{{ status.label }}</Text></HStack>
        </MetadataListItem>
        <MetadataListItem label="Priority"><Badge :variant="priority.badge" :label="priority.label" /></MetadataListItem>
        <MetadataListItem label="Assignee">
          <HStack :gap="2" v-align="center"><Avatar :name="assignee" size="sm" /><Text type="body">{{ assignee }}</Text></HStack>
        </MetadataListItem>
        <MetadataListItem label="Reporter">
          <HStack :gap="2" v-align="center"><Avatar name="Sofia Alvarez" size="sm" /><Text type="body">Sofia Alvarez</Text></HStack>
        </MetadataListItem>
        <MetadataListItem label="Start date"><Timestamp value="2026-03-02" format="date" type="body" color="primary" /></MetadataListItem>
        <MetadataListItem label="Due date"><Timestamp value="2026-03-18" format="date" type="body" color="primary" /></MetadataListItem>
        <MetadataListItem label="Sprint"><Text type="body">Sprint 24 · Mar 2 – Mar 15</Text></MetadataListItem>
        <MetadataListItem label="Parent"><Link href="#" @click.prevent>PLT-192 · Activation initiative</Link></MetadataListItem>
        <MetadataListItem label="Labels">
          <HStack :gap="1" wrap="wrap"><Token v-for="label in fields.labels" :key="label.id" :label="label.label" :color="label.color" size="sm" /></HStack>
        </MetadataListItem>
        <MetadataListItem label="Team"><Text type="body">Platform · Growth pod</Text></MetadataListItem>
      </MetadataList>
    </VStack>

    <VStack :gap="4">
      <Heading :level="3">Watchers</Heading>
      <AvatarGroup size="md"><Avatar v-for="name in WATCHERS" :key="name" :name="name" /></AvatarGroup>
    </VStack>

    <VStack :gap="4">
      <Heading :level="3">Linked items</Heading>
      <VStack :gap="1">
        <ClickableCard v-for="item in LINKED_ITEMS" :key="item.id" :label="`Open ${item.id}: ${item.title}`" href="#" :padding="3" @click.prevent>
          <VStack :gap="0">
            <Text type="supporting" color="secondary">{{ item.id }}</Text>
            <Text type="body" weight="semibold">{{ item.title }}</Text>
          </VStack>
        </ClickableCard>
      </VStack>
    </VStack>
  </VStack>
</template>
