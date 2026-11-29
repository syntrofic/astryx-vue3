<script setup lang="ts">
import {nextTick, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ChatComposer, ChatMessage, ChatMessageBubble, ChatMessageList, ChatSystemMessage} from '@syntrofic/core/Chat';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Item} from '@syntrofic/core/Item';
import {Link} from '@syntrofic/core/Link';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {shellIcon} from '../../../templates/shared/shellIcons';

const questions = ['Reschedule delivery', 'Update shipping address', 'Start a return'];
const draft = ref('');
const messages = ref<string[]>([]);
const viewport = ref<HTMLElement>();
const toast = useToast();
function demo(body: string, id: string) { toast({body: `Demo: ${body}`, uniqueID: id}); }
async function submitMessage() {
  const message = draft.value.trim();
  if (!message) return;
  messages.value.push(message);
  draft.value = '';
  await nextTick();
  if (viewport.value) viewport.value.scrollTop = viewport.value.scrollHeight;
}
</script>

<template>
  <Card :padding="0" height="100%" class="showcase-chat-card">
    <VStack :gap="0" height="100%">
      <HStack :gap="3" h-align="between" v-align="center" class="showcase-chat-card__header">
        <Heading :level="2">Studio AI</Heading>
        <HStack :gap="1" v-align="center">
          <Button label="Export conversation" tooltip="Export conversation" variant="ghost" size="sm" is-icon-only
            @click="demo('the conversation would export here', 'export-chat')">
            <template #icon><Icon :icon="shellIcon('DownloadIcon')" size="sm" /></template>
          </Button>
          <Button label="Close chat" tooltip="Close chat" variant="ghost" size="sm" is-icon-only
            @click="demo('the chat would close here', 'close-chat')"><template #icon><Icon icon="close" size="sm" /></template></Button>
        </HStack>
      </HStack>
      <Divider variant="subtle" />
      <div ref="viewport" class="showcase-chat__viewport" aria-label="Studio AI conversation">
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
                  <Item label="Items" description="Minimalist Watch · Linen Throw"><template #end-content><Text type="body" weight="bold">$248</Text></template></Item>
                  <Item label="Shipping" description="UPS Ground"><template #end-content><Text type="body" weight="bold">$12</Text></template></Item>
                  <Item label="Estimated arrival" description="Tomorrow by 8pm"><template #end-content><Badge variant="green" label="On time" /></template></Item>
                  <Item label="Tracking" description="UPS 1Z 999 AA1 0123 4567 84"><template #end-content><Link href="#" @click.prevent>Track</Link></template></Item>
                </VStack>
              </Card>
            </VStack>
          </ChatMessage>
          <ChatMessage v-for="(message, index) in messages" :key="index" sender="user">
            <ChatMessageBubble variant="filled">{{ message }}</ChatMessageBubble>
          </ChatMessage>
        </ChatMessageList>
      </div>
      <Divider variant="subtle" />
      <VStack :gap="2" class="showcase-chat-card__footer">
        <HStack :gap="1" h-align="center" wrap="wrap">
          <Button v-for="question in questions" :key="question" :label="question" variant="secondary" size="sm" @click="draft = question" />
        </HStack>
        <ChatComposer v-model:value="draft" placeholder="Ask Studio AI…" :on-submit="submitMessage">
          <template #footer-actions>
            <Button variant="ghost" size="md" is-icon-only label="Attach" tooltip="Attach" icon="upload"
              @click="demo('a file picker would open here', 'attach')" />
          </template>
          <template #send-actions>
            <Button variant="ghost" size="md" is-icon-only label="Voice input" tooltip="Voice input" icon="microphone"
              @click="demo('voice input would start here', 'voice')" />
          </template>
        </ChatComposer>
      </VStack>
    </VStack>
  </Card>
</template>

<style scoped>
.showcase-chat-card { overflow: hidden; }
.showcase-chat-card__header { padding: var(--spacing-4) var(--spacing-4) var(--spacing-3); }
.showcase-chat-card__footer { padding: var(--spacing-3) var(--spacing-4) var(--spacing-4); }
.showcase-chat__viewport { flex: 1 1 auto; min-height: 300px; max-height: 720px; overflow-y: auto; padding: var(--spacing-3) var(--spacing-4); }
</style>
