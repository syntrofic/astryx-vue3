<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SEmptyState, SIcon, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard>
    <SEmptyState title="No projects yet" description="Create your first project to start organizing your work. You can invite team members after.">
      <template #media>
        <SIcon name="template:folder-add" size="lg" />
      </template>
      <template #actions>
        <SButton label="Import" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: a project import would start here&quot;})" />
        <SButton label="Create project" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: a new project form would open here&quot;})" />
      </template>
    </SEmptyState>
  </SCard>
</template>
