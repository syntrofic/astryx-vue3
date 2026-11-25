<script setup lang="ts">
import {computed, h, ref} from 'vue';
import {AppShell} from '@syntrofic/core/AppShell';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {ChatComposer, ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList, ChatMessageMetadata} from '@syntrofic/core/Chat';
import {Drawer} from '@syntrofic/core/Drawer';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Layout, LayoutContent, LayoutHeader, LayoutPanel} from '@syntrofic/core/Layout';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Timestamp} from '@syntrofic/core/Timestamp';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import MessagingThread from './MessagingThread.vue';
import {
  CHANNELS, DIRECT_MESSAGES, INITIAL_MESSAGES, INITIAL_THREADS, INITIAL_UNREAD,
  PRESENCE_LABEL, PRESENCE_VARIANT, USERS,
} from './data';
import type {StreamMessage, ThreadReply} from './data';

const conversationId = ref('design-systems');
const messages = ref<Record<string, StreamMessage[]>>({...INITIAL_MESSAGES});
const threads = ref<Record<string, ThreadReply[]>>({...INITIAL_THREADS});
const unread = ref({...INITIAL_UNREAD});
const threadId = ref<string | null>('m3');
const drawerOpen = ref(false);
const searchQuery = ref('');
const isNarrow = useMediaQuery('(max-width: 1024px)');
const showToast = useToast();
const channel = computed(() => CHANNELS.find(item => item.id === conversationId.value));
const dm = computed(() => DIRECT_MESSAGES.find(item => item.id === conversationId.value));
const title = computed(() => channel.value?.name ?? USERS[dm.value?.userId ?? 'you'].name);
const threadTitle = computed(() => channel.value ? '#' + channel.value.name : title.value);
const stream = computed(() => messages.value[conversationId.value] ?? []);
const threadRoot = computed(() => stream.value.find(message => message.id === threadId.value));
const replies = computed(() => threadId.value ? threads.value[threadId.value] ?? [] : []);
const query = computed(() => searchQuery.value.trim().toLowerCase());
const visibleChannels = computed(() => CHANNELS.filter(item => item.name.toLowerCase().includes(query.value)));
const visibleDms = computed(() => DIRECT_MESSAGES.filter(item => USERS[item.userId].name.toLowerCase().includes(query.value)));

function demo(what: string) {
  showToast({body: `Demo: ${what} would open here`, uniqueID: what});
}
function closeThread() {
  threadId.value = null;
  drawerOpen.value = false;
}
function openConversation(id: string) {
  conversationId.value = id;
  unread.value[id] = 0;
  closeThread();
}
function openThread(id: string) {
  threadId.value = id;
  drawerOpen.value = true;
}
function sendMessage(text: string) {
  const body = text.trim();
  if (!body) return;
  const id = conversationId.value;
  const current = messages.value[id] ?? [];
  messages.value[id] = [...current, {
    id: `sent-${id}-${current.length}`, userId: 'you', time: new Date().toISOString(), bubbles: [body],
  }];
}
function sendReply(text: string) {
  const body = text.trim();
  const id = threadId.value;
  if (!body || !id) return;
  const current = threads.value[id] ?? [];
  threads.value[id] = [...current, {
    id: `reply-${id}-${current.length}`, userId: 'you', time: new Date().toISOString(), text: body,
  }];
}
function groupPosition(index: number, count: number) {
  if (count === 1) return undefined;
  if (index === 0) return 'first';
  return index === count - 1 ? 'last' : 'middle';
}
function metadata(message: StreamMessage) {
  const count = threads.value[message.id]?.length ?? 0;
  return h(ChatMessageMetadata, {
    timestamp: h(Timestamp, {value: message.time, format: 'time'}),
    footer: count ? h(Button, {
      label: count === 1 ? '1 reply' : count + ' replies',
      variant: 'ghost', size: 'sm', onClick: () => openThread(message.id),
    }) : undefined,
  });
}
</script>

<template>
  <AppShell :content-padding="0" class="tpl-messaging-shell">
    <template #sideNav>
      <SideNav :resizable="{defaultWidth: 260, minWidth: 220, maxWidth: 360}">
        <template #header>
          <SideNavHeading heading="Astryx HQ">
            <template #icon><Avatar name="Astryx HQ" size="sm" /></template>
            <template #headerEndContent>
              <IconButton label="New message" tooltip="New message" variant="ghost" size="sm" @click="demo('A new message')">
                <template #icon><Icon icon="externalLink" size="sm" color="inherit" /></template>
              </IconButton>
            </template>
          </SideNavHeading>
        </template>
        <template #topContent>
          <TextInput v-model:value="searchQuery" label="Jump to" is-label-hidden placeholder="Jump to..." has-clear>
            <template #start-icon><Icon icon="search" /></template>
          </TextInput>
        </template>
        <SideNavSection title="Channels">
          <SideNavItem v-for="item in visibleChannels" :key="item.id" :label="item.name"
            :is-selected="conversationId === item.id" @click="openConversation(item.id)">
            <template #icon><Icon icon="viewColumns" /></template>
            <template v-if="unread[item.id] > 0" #endContent><Badge :label="unread[item.id]" /></template>
          </SideNavItem>
        </SideNavSection>
        <SideNavSection title="Direct messages">
          <SideNavItem v-for="item in visibleDms" :key="item.id" :label="USERS[item.userId].name"
            :is-selected="conversationId === item.id" @click="openConversation(item.id)">
            <template #endContent>
              <HStack :gap="2" v-align="center">
                <StatusDot :variant="PRESENCE_VARIANT[item.presence]" :label="PRESENCE_LABEL[item.presence]" />
                <Badge v-if="unread[item.id] > 0" :label="unread[item.id]" />
              </HStack>
            </template>
          </SideNavItem>
        </SideNavSection>
        <template #footer>
          <SideNavSection title="Account" is-header-hidden>
            <SideNavItem label="Preferences" @click="demo('Preferences')">
              <template #icon><Icon icon="wrench" /></template>
            </SideNavItem>
          </SideNavSection>
        </template>
      </SideNav>
    </template>
    <Layout height="fill">
      <template #header>
        <LayoutHeader has-divider :padding="3">
          <HStack :gap="3" v-align="center">
            <Icon v-if="channel" icon="viewColumns" size="sm" />
            <Avatar v-else :name="title" size="sm" />
            <StackItem size="fill">
              <VStack :gap="0">
                <Heading :level="3">{{ title }}</Heading>
                <Text type="supporting" color="secondary" :max-lines="1">{{ channel?.topic ?? PRESENCE_LABEL[dm?.presence ?? 'offline'] }}</Text>
              </VStack>
            </StackItem>
            <IconButton v-if="channel" label="Members" tooltip="Members" variant="ghost" size="sm"
              @click="demo('The #' + channel.name + ' member list')">
              <template #icon><Icon icon="menu" size="sm" color="inherit" /></template>
            </IconButton>
          </HStack>
        </LayoutHeader>
      </template>
      <template #content>
        <LayoutContent :padding="0" :is-scrollable="false">
          <VStack height="100%">
            <ChatLayout :key="conversationId" class="tpl-messaging-chat">
              <template #composer>
                <ChatComposer :placeholder="'Message ' + threadTitle" @submit="sendMessage" />
              </template>
              <template #empty-state>
                <EmptyState title="No messages yet" description="Start the conversation. Messages posted here are visible to everyone in it.">
                  <template #icon><Icon icon="viewColumns" size="lg" /></template>
                </EmptyState>
              </template>
              <template v-if="stream.length" #default>
                <ChatMessageList density="balanced">
                  <ChatMessage v-for="message in stream" :key="message.id"
                    :sender="message.userId === 'you' ? 'user' : 'assistant'">
                    <template v-if="message.userId !== 'you'" #avatar><Avatar :name="USERS[message.userId].name" size="md" /></template>
                    <ChatMessageBubble v-for="(bubble, index) in message.bubbles" :key="index"
                      :group="groupPosition(index, message.bubbles.length)"
                      :name="message.userId !== 'you' && index === 0 ? USERS[message.userId].name : undefined"
                      :metadata="index === message.bubbles.length - 1 ? metadata(message) : undefined">
                      {{ bubble }}
                    </ChatMessageBubble>
                  </ChatMessage>
                </ChatMessageList>
              </template>
            </ChatLayout>
          </VStack>
        </LayoutContent>
      </template>
      <template v-if="threadRoot && !isNarrow" #end>
        <LayoutPanel :width="340" :padding="0" has-divider>
          <MessagingThread :title="threadTitle" :root="threadRoot" :replies="replies" @close="closeThread" @reply="sendReply" />
        </LayoutPanel>
      </template>
    </Layout>
    <Drawer label="Thread" :is-open="isNarrow && drawerOpen && !!threadRoot" :width="360" :padding="0"
      @update:isOpen="drawerOpen = $event">
      <MessagingThread v-if="isNarrow && threadRoot" :title="threadTitle" :root="threadRoot"
        :replies="replies" @close="closeThread" @reply="sendReply" />
    </Drawer>
  </AppShell>
</template>

<style scoped>
.tpl-messaging-shell {height: 100dvh;}
.tpl-messaging-chat {height: 100%; min-height: 0;}
</style>
