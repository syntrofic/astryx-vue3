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
  <EmptyState title="No results found" description="Try adjusting your search terms or clearing filters to see more results.">
    <template #icon><Icon :icon="SearchIcon" size="lg" /></template>
    <template #actions>
      <Button label="Go back" variant="secondary" @click="toast({body: 'Demo: you would go back to the previous page here'})" />
      <Button label="Clear filters" variant="primary" @click="toast({body: 'Demo: your filters would be cleared here'})" />
    </template>
  </EmptyState>
</template>
