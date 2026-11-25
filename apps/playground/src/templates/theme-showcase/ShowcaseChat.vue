<script setup lang="ts">
import {nextTick, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ChatMessage, ChatMessageBubble, ChatMessageList, ChatSystemMessage} from '@syntrofic/core/Chat';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {useToast} from '@syntrofic/core/Toast';

const questions = ['Reschedule delivery', 'Update shipping address', 'Start a return'];
const draft = ref('');
const messages = ref<string[]>([]);
const viewport = ref<HTMLElement>();
const toast = useToast();

async function submit() {
  const message = draft.value.trim();
  if (!message) return;
  messages.value.push(message);
  draft.value = '';
  await nextTick();
  if (viewport.value) viewport.value.scrollTop = viewport.value.scrollHeight;
}
</script>

<template>
  <Card :padding="4" height="100%">
    <VStack :gap="3" height="100%">
      <HStack :gap="2" h-align="between" v-align="center">
        <Heading :level="2">Studio AI</Heading>
        <HStack :gap="1">
          <Button label="Export conversation" icon="externalLink" variant="ghost" is-icon-only size="sm"
            @click="toast({body:'Demo: the conversation would export here',uniqueID:'export-chat'})" />
          <Button label="Close chat" icon="close" variant="ghost" is-icon-only size="sm"
            @click="toast({body:'Demo: the chat would close here',uniqueID:'close-chat'})" />
        </HStack>
      </HStack>
      <Divider />
      <div ref="viewport" class="showcase-chat__messages">
        <ChatMessageList>
          <ChatSystemMessage>Today</ChatSystemMessage>
          <ChatMessage sender="user"><ChatMessageBubble variant="filled">Where’s my order?</ChatMessageBubble></ChatMessage>
          <ChatMessage sender="assistant">
            <VStack :gap="3">
              <Text type="body">Your order #1043 — the Minimalist Watch and Linen Throw — shipped this morning from the Aisle 3 warehouse and is currently in transit with UPS. It’s on track to arrive at your address by end of day tomorrow.</Text>
              <Text type="body">Let me know if you’d like to reschedule the delivery, redirect it to a pickup point, or start a return once it arrives.</Text>
            </VStack>
          </ChatMessage>
          <ChatMessage sender="user"><ChatMessageBubble variant="filled">Can you show me the full details?</ChatMessageBubble></ChatMessage>
          <ChatMessage sender="assistant">
            <VStack :gap="3">
              <Text type="body">Here’s everything I have on order #1043:</Text>
              <Card :padding="3">
                <VStack :gap="1">
                  <Text type="body">Items · Minimalist Watch and Linen Throw · $248</Text>
                  <Text type="body">Shipping · UPS Ground · $12</Text>
                  <Text type="body">Estimated arrival · Tomorrow by 8pm</Text>
                  <Text type="body">Tracking · UPS 1Z 999 AA1 0123 4567 84</Text>
                </VStack>
              </Card>
            </VStack>
          </ChatMessage>
          <ChatMessage v-for="(message, index) in messages" :key="index" sender="user">
            <ChatMessageBubble variant="filled">{{ message }}</ChatMessageBubble>
          </ChatMessage>
        </ChatMessageList>
      </div>
      <Divider />
      <HStack :gap="1" h-align="center" wrap="wrap">
        <Button v-for="question in questions" :key="question" :label="question" variant="secondary" size="sm" @click="draft = question" />
      </HStack>
      <form @submit.prevent="submit">
        <VStack :gap="2">
          <TextArea v-model:value="draft" label="Ask Studio AI" is-label-hidden placeholder="Ask Studio AI…" :rows="2" />
          <HStack :gap="1" h-align="end">
            <Button label="Attach" :icon="'upload'" is-icon-only variant="ghost" @click="toast({body:'Demo: a file picker would open here',uniqueID:'attach'})" />
            <Button label="Voice input" icon="microphone" is-icon-only variant="ghost" @click="toast({body:'Demo: voice input would start here',uniqueID:'voice'})" />
            <Button label="Send" type="submit" variant="primary" :is-disabled="!draft.trim()" />
          </HStack>
        </VStack>
      </form>
    </VStack>
  </Card>
</template>

<style scoped>
.showcase-chat__messages { flex: 1; block-size: 380px; min-block-size: 260px; max-block-size: 460px; overflow-y: auto; }
</style>
