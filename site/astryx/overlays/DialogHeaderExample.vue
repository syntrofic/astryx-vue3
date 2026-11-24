<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed } from 'vue'
import { SCard, SDialog, SText } from '../../../src'

const props = defineProps<{ example: string }>()
const basic = computed(() => props.example === 'DialogHeaderBasic')
</script>

<template>
  <SDialog :open="true" inline show-close-button @update:open="() => {}"
    :title="basic ? 'Invite teammates' : 'Edit Profile'"
    :description="basic ? 'Send invitations to join your workspace' : 'Update your personal information'">
    <SText v-if="basic" type="body" color="secondary">Dialog body content goes here.</SText>
    <SCard v-else variant="muted"><SText type="body" color="secondary">Dialog body content goes here.</SText></SCard>
  </SDialog>
</template>
