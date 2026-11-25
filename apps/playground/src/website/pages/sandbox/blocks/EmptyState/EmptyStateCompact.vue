<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {HStack} from '@syntrofic/core/Layout';
import {useToast} from '@syntrofic/core/Toast';
import {InboxIcon} from './emptyStateBlockIcons';

const toast = useToast();
</script>

<template>
  <EmptyState title="No notifications" description="You're all caught up. New notifications will appear here." is-compact>
    <template #icon><Icon :icon="InboxIcon" size="lg" /></template>
    <template #actions>
      <HStack :gap="2">
        <Button label="Settings" variant="secondary" size="sm" @click="toast({body: 'Demo: notification settings would open here'})" />
        <Button label="Refresh" variant="primary" size="sm" @click="toast({body: 'Demo: notifications would be checked again here'})" />
      </HStack>
    </template>
  </EmptyState>
</template>
