<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {BottomSheet, Button, Heading, Icon, List, ListItem, Section, Text, VStack} from '@syntrofic/core';
import {TagIcon, UserIcon} from '../../../../../templates/shared/templateIcons';
import CalendarBlockIcon from '../HoverCard/CalendarBlockIcon.vue';

const open = ref(false);
const actions = [
  [UserIcon, 'Assign owner', 'Route follow-up to a teammate.'],
  [TagIcon, 'Add label', 'Group this item with related work.'],
  [CalendarBlockIcon, 'Set due date', 'Pick a reminder for review.'],
] as const;
</script>

<template>
  <Button label="Open project actions" @click="open = true" />
  <BottomSheet v-model:is-open="open" label="Project actions" height="hug">
    <Section :padding-block="4" :padding-inline="1">
      <VStack :gap="3">
        <VStack :gap="1" style="margin-inline-start: var(--spacing-3)">
          <Heading :level="3">Project actions</Heading>
          <Text type="supporting" color="secondary">Use this modal touch surface when the task should move away from its trigger and stay close to the bottom edge.</Text>
        </VStack>
        <List density="spacious">
          <ListItem v-for="[icon, label, description] in actions" :key="label" :label="label" :description="description"
            @click="open = false">
            <template #start><Icon :icon="icon" size="md" color="secondary" /></template>
          </ListItem>
        </List>
      </VStack>
    </Section>
  </BottomSheet>
</template>
