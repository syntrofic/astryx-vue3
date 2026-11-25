<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {useToast} from '@syntrofic/core/Toast';
import {SearchIcon} from '../../../../../templates/shared/templateIcons';

const toast = useToast();
</script>

<template>
  <EmptyState title="No results found" description="Try adjusting your search or filters to find what you need.">
    <template #icon><Icon :icon="SearchIcon" size="lg" /></template>
    <template #actions>
      <Button label="Clear filters" variant="secondary" @click="toast({body: 'Demo: your filters would be cleared here'})" />
    </template>
  </EmptyState>
</template>
