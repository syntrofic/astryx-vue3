<script setup lang="ts">
import {computed} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {ChatComposer} from '@syntrofic/core/Chat';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {USERS} from './data';
import type {StreamMessage, ThreadReply} from './data';

const props = defineProps<{title: string; root: StreamMessage; replies: ThreadReply[]}>();
defineEmits<{close: []; reply: [text: string]}>();
const rows = computed(() => [
  {id: props.root.id, userId: props.root.userId, time: props.root.time, text: props.root.bubbles.at(-1) ?? ''},
  ...props.replies,
]);
</script>

<template>
  <Layout height="fill">
    <template #header>
      <LayoutHeader has-divider :padding="3">
        <HStack :gap="2" v-align="center">
          <StackItem size="fill">
            <VStack :gap="0">
              <Heading :level="4">Thread</Heading>
              <Text type="supporting" color="secondary" :max-lines="1">{{ title }}</Text>
            </VStack>
          </StackItem>
          <IconButton label="Close thread" tooltip="Close thread" variant="ghost" size="sm" @click="$emit('close')">
            <template #icon><Icon icon="close" size="sm" color="inherit" /></template>
          </IconButton>
        </HStack>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent :padding="3">
        <VStack :gap="4">
          <template v-for="(row, index) in rows" :key="row.id">
            <HStack :gap="2" v-align="start">
              <Avatar :name="USERS[row.userId].name" size="sm" />
              <StackItem size="fill">
                <VStack :gap="0.5">
                  <HStack :gap="2" v-align="center" wrap="wrap">
                    <Text type="body" weight="bold">{{ USERS[row.userId].name }}</Text>
                    <Timestamp :value="row.time" format="time" color="secondary" />
                  </HStack>
                  <Text type="body">{{ row.text }}</Text>
                </VStack>
              </StackItem>
            </HStack>
            <Divider v-if="index === 0" />
          </template>
        </VStack>
      </LayoutContent>
    </template>
    <template #footer>
      <LayoutFooter :padding="3">
        <ChatComposer :key="root.id" placeholder="Reply in thread" @submit="$emit('reply', $event)" />
      </LayoutFooter>
    </template>
  </Layout>
</template>
