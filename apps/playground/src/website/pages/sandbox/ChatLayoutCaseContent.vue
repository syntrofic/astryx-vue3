<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, onMounted, ref, shallowRef, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ChatComposer, ChatComposerInput, ChatLayout, ChatMessage, ChatMessageBubble, ChatMessageList, ChatSystemMessage} from '@syntrofic/core/Chat';
import {Icon} from '@syntrofic/core/Icon';
import {Markdown} from '@syntrofic/core/Markdown';
import {
  CHAT_LAYOUT_CASE_INFO, OPENING_REPLY_ID, REPLY, STREAM_INTERVAL_MS, STREAM_STEP,
  seedFor, type ChatLayoutCase,
} from './chatLayoutData';

const {chatCase} = defineProps<{chatCase: ChatLayoutCase}>();
const info = CHAT_LAYOUT_CASE_INFO[chatCase];
// Heroicons v2.2.0, MIT. See ../../../templates/shared/LICENSE.heroicons.
function actionIcon(path: string) {
  return () => h('svg', {
    fill: 'none', viewBox: '0 0 24 24', 'stroke-width': '1.5', stroke: 'currentColor', 'aria-hidden': 'true', 'data-slot': 'icon',
  }, [h('path', {'stroke-linecap': 'round', 'stroke-linejoin': 'round', d: path})]);
}
const mentionIcon = actionIcon('M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm0 0c0 1.657 1.007 3 2.25 3S21 13.657 21 12a9 9 0 1 0-2.636 6.364M16.5 12V8.25');
const attachIcon = actionIcon('m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01m5.699-9.941-7.81 7.81a1.5 1.5 0 0 0 2.112 2.13');
const documentScroll = {scrollRef: shallowRef<HTMLElement | null>(null)};
const messages = ref(seedFor(chatCase));
const streamingId = ref<number | null>(chatCase === 'streaming' ? OPENING_REPLY_ID : null);
let nextId = 1000;
const activeId = computed(() => {
  const reply = messages.value.find(message => message.id === streamingId.value);
  return reply && reply.text.length < REPLY.length ? reply.id : null;
});

onMounted(() => {
  documentScroll.scrollRef.value = document.documentElement;
  watch(activeId, (id, _previous, onCleanup) => {
    if (id == null) return;
    const timer = setInterval(() => {
      messages.value = messages.value.map(message => message.id === id
        ? {...message, text: REPLY.slice(0, message.text.length + STREAM_STEP)}
        : message);
    }, STREAM_INTERVAL_MS);
    onCleanup(() => clearInterval(timer));
  }, {immediate: true});
});

function send(text: string): void {
  messages.value = [...messages.value, {id: nextId++, sender: 'user', text}];
  if (chatCase === 'streaming') {
    const id = nextId++;
    messages.value = [...messages.value, {id, sender: 'assistant', text: ''}];
    streamingId.value = id;
  }
}
</script>

<template>
  <ChatLayout v-bind="info.scroll === 'document' ? documentScroll : {}">
    <template #composer>
      <ChatComposer :on-submit="send">
        <template #input><ChatComposerInput placeholder="Message" /></template>
        <template v-if="chatCase === 'composer'" #header-actions>
          <Button label="Mention" variant="ghost" size="sm" is-icon-only>
            <template #icon><Icon :icon="mentionIcon" /></template>
          </Button>
          <Button label="Attach" variant="ghost" size="sm" is-icon-only>
            <template #icon><Icon :icon="attachIcon" /></template>
          </Button>
        </template>
      </ChatComposer>
    </template>
    <ChatMessageList>
      <ChatSystemMessage>{{ info.label }}</ChatSystemMessage>
      <ChatMessage v-for="message in messages" :key="message.id" :sender="message.sender">
        <ChatMessageBubble v-if="message.sender === 'user'">{{ message.text }}</ChatMessageBubble>
        <Markdown v-else density="compact" :children="message.text" :is-streaming="message.id === activeId" />
      </ChatMessage>
    </ChatMessageList>
  </ChatLayout>
</template>
