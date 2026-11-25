<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Stack';
import ChatLayoutCaseContent from './ChatLayoutCaseContent.vue';
import {CHAT_LAYOUT_CASE_INFO, parseChatLayoutCase} from './chatLayoutData';

const props = defineProps<{caseId?: string}>();
const chatCase = parseChatLayoutCase(props.caseId ?? null);
</script>

<template>
  <ChatLayoutCaseContent v-if="CHAT_LAYOUT_CASE_INFO[chatCase].scroll === 'document'" :chat-case="chatCase" />
  <VStack v-else height="100dvh" :padding="4">
    <Card height="70dvh" :padding="0">
      <VStack height="100%"><ChatLayoutCaseContent :chat-case="chatCase" /></VStack>
    </Card>
  </VStack>
</template>
