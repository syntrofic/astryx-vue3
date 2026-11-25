<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {
  ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata, ChatSystemMessage,
  ChatTokenizedText, ChatToolCalls, type ChatToolCallItem,
} from '@syntrofic/core/Chat';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Icon} from '@syntrofic/core/Icon';
import {Markdown} from '@syntrofic/core/Markdown';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {Token} from '@syntrofic/core/Token';
import {shellIcon} from '../shared/shellIcons';
import {
  ARTIFACT_SUMMARY, ARTIFACT_TITLE, MENTION_TOKENS, REFRESH_CODE, REFRESH_EXPLANATION,
  ROLLOUT_STATUS, TEST_CODE, TEST_RESULTS,
} from './conversationData';

defineEmits<{openArtifact: []}>();

const reads: ChatToolCallItem[] = [
  {name: 'read', target: 'auth-service.ts', status: 'complete', duration: '45ms'},
  {name: 'read', target: 'middleware.ts', status: 'complete', duration: '38ms'},
  {name: 'bash', target: 'grep -rn "refreshToken" src/', status: 'complete', duration: '120ms', node: 'cli:remote-server'},
];
const edits: ChatToolCallItem[] = [
  {name: 'edit', target: 'middleware.ts', status: 'complete', duration: '85ms', additions: 8, deletions: 2},
];
const testCalls: ChatToolCallItem[] = [
  {name: 'read', target: 'middleware.test.ts', status: 'complete', duration: '32ms'},
  {name: 'edit', target: 'middleware.test.ts', status: 'complete', duration: '110ms', additions: 24, deletions: 0},
  {name: 'bash', target: 'yarn test middleware', status: 'complete', duration: '3.2s', node: 'cli:remote-server'},
];
const rollout: ChatToolCallItem[] = [
  {name: 'edit', target: 'docs/token-refresh.md', status: 'running', node: 'cli:remote-server'},
];
const avatar = () => h(Avatar, {name: 'Agent', size: 'md'});

function timestamp(time: string) {
  return h(Timestamp, {value: `2026-04-29T${time}`, format: 'time'});
}

function metadata(time: string, delivered = false) {
  return h(ChatMessageMetadata, {timestamp: timestamp(time), status: delivered ? 'delivered' : undefined});
}
</script>

<template>
  <ChatMessageList>
    <ChatSystemMessage variant="divider">Today</ChatSystemMessage>
    <ChatMessage sender="user">
      <HStack :gap="1" wrap="wrap">
        <Token label="auth-service.ts" />
        <Token label="middleware.ts" />
      </HStack>
      <ChatMessageBubble :metadata="metadata('10:15:00')">
        <ChatTokenizedText
          :tokens="MENTION_TOKENS"
          children="@agent Can you review these auth files? The JWT refresh logic seems broken — tokens expire but the middleware doesn't catch it." />
      </ChatMessageBubble>
    </ChatMessage>

    <ChatMessage sender="assistant" :avatar="avatar()">
      <ChatMessageBubble variant="ghost">
        Looking into the auth files now. Let me read through the code and trace the token refresh flow.
      </ChatMessageBubble>
      <ChatToolCalls default-is-expanded :calls="reads" />
      <ChatMessageBubble variant="ghost"><Markdown density="compact" :children="REFRESH_EXPLANATION" /></ChatMessageBubble>
      <ChatMessageBubble variant="ghost"><CodeBlock title="middleware.ts" language="typescript" :code="REFRESH_CODE" /></ChatMessageBubble>
      <ChatToolCalls :calls="edits" />
      <ChatMessageMetadata :timestamp="timestamp('10:15:30')">
        <template #footer><Text type="supporting" color="secondary">Agent</Text></template>
      </ChatMessageMetadata>
    </ChatMessage>

    <ChatMessage sender="user">
      <ChatMessageBubble group="first">Nice catch, that makes sense</ChatMessageBubble>
      <ChatMessageBubble group="last" :metadata="metadata('10:16:00', true)">
        Can you also add a test for the refresh path?
      </ChatMessageBubble>
    </ChatMessage>

    <ChatMessage sender="assistant" :avatar="avatar()">
      <ChatToolCalls default-is-expanded :calls="testCalls" />
      <ChatMessageBubble variant="ghost"><Markdown density="compact" :children="TEST_RESULTS" /></ChatMessageBubble>
      <ChatMessageBubble variant="ghost"><CodeBlock title="middleware.test.ts" language="typescript" :code="TEST_CODE" /></ChatMessageBubble>
      <ChatMessageMetadata :timestamp="timestamp('10:16:45')" />
    </ChatMessage>

    <ChatSystemMessage>Changes saved to workspace</ChatSystemMessage>
    <ChatMessage sender="user">
      <ChatMessageBubble :metadata="metadata('10:18:00')">
        Looks solid. Before I open the PR, can you write up a short design doc explaining the token-refresh flow for the team?
      </ChatMessageBubble>
    </ChatMessage>

    <ChatMessage sender="assistant" :avatar="avatar()">
      <ChatMessageBubble variant="ghost"><Markdown density="compact" :children="ARTIFACT_SUMMARY" /></ChatMessageBubble>
      <ChatMessageBubble variant="ghost" width="100%" :metadata="metadata('10:18:40')">
        <ClickableCard :label="`Open ${ARTIFACT_TITLE}`" variant="muted" :padding="3" :max-width="360" @click="$emit('openArtifact')">
          <HStack :gap="3" v-align="center" width="100%">
            <Icon :icon="shellIcon('DocumentIcon')" size="md" color="secondary" />
            <StackItem size="fill">
              <VStack :gap="0">
                <Text type="label" weight="semibold">{{ ARTIFACT_TITLE }}</Text>
                <Text type="supporting" color="secondary">Document</Text>
              </VStack>
            </StackItem>
            <Icon icon="chevronRight" size="sm" color="secondary" />
          </HStack>
        </ClickableCard>
      </ChatMessageBubble>
    </ChatMessage>

    <ChatMessage sender="user">
      <ChatMessageBubble :metadata="metadata('10:20:00', true)">
        This is great. Can you add a section on rollout and monitoring at the end?
      </ChatMessageBubble>
    </ChatMessage>
    <ChatMessage sender="assistant" :avatar="avatar()">
      <ChatMessageBubble variant="ghost"><Markdown density="compact" :children="ROLLOUT_STATUS" /></ChatMessageBubble>
      <ChatToolCalls :calls="rollout" />
      <ChatMessageMetadata :timestamp="timestamp('10:20:30')" />
    </ChatMessage>
  </ChatMessageList>
</template>
