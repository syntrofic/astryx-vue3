<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {useToast} from '@syntrofic/core/Toast';
import {FolderAddIcon} from './emptyStateBlockIcons';

const toast = useToast();
</script>

<template>
  <Card>
    <EmptyState title="No projects yet" description="Create your first project to start organizing your work. You can invite team members after.">
      <template #icon><Icon :icon="FolderAddIcon" size="lg" /></template>
      <template #actions>
        <Button label="Import" variant="secondary" @click="toast({body: 'Demo: a project import would start here'})" />
        <Button label="Create project" variant="primary" @click="toast({body: 'Demo: a new project form would open here'})" />
      </template>
    </EmptyState>
  </Card>
</template>
