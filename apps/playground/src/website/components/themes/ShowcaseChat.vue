<script setup lang="ts">
import {nextTick, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ChatComposer, ChatMessage, ChatMessageBubble, ChatMessageList, ChatSystemMessage} from '@syntrofic/core/Chat';
import {Icon} from '@syntrofic/core/Icon';
import {Item} from '@syntrofic/core/Item';
import {Layout, LayoutContent, LayoutFooter, LayoutHeader} from '@syntrofic/core/Layout';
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
    <Layout height="fill" :padding="4">
      <template #header>
        <LayoutHeader has-divider>
          <HStack :gap="3" h-align="between" vAlign="center">
            <Heading :level="2">Studio AI</Heading>
            <HStack :gap="1" vAlign="center">
              <Button label="Export conversation" tooltip="Export conversation" variant="ghost" size="sm" is-icon-only
                @click="demo('the conversation would export here', 'export-chat')">
                <template #icon><Icon :icon="shellIcon('DownloadIcon')" size="sm" /></template>
              </Button>
              <Button label="Close chat" tooltip="Close chat" variant="ghost" size="sm" is-icon-only
                @click="demo('the chat would close here', 'close-chat')">
                <template #icon><Icon icon="close" size="sm" /></template>
              </Button>
            </HStack>
          </HStack>
        </LayoutHeader>
      </template>
      <template #footer>
        <LayoutFooter>
          <VStack :gap="2">
            <HStack :gap="1" h-align="center" wrap="wrap">
              <Button v-for="question in questions" :key="question" :label="question" variant="secondary" size="sm" @click="draft = question" />
            </HStack>
            <ChatComposer v-model:value="draft" placeholder="Ask Studio AI…" :on-submit="submitMessage">
              <template #footer-actions>
                <Button variant="ghost" size="md" is-icon-only label="Attach" tooltip="Attach"
                  @click="demo('a file picker would open here', 'attach')">
                  <template #icon><Icon :icon="shellIcon('AddIcon')" size="sm" /></template>
                </Button>
              </template>
              <template #send-actions>
                <Button variant="ghost" size="md" is-icon-only label="Voice input" tooltip="Voice input"
                  @click="demo('voice input would start here', 'voice')">
                  <template #icon><Icon icon="microphone" size="sm" /></template>
                </Button>
              </template>
            </ChatComposer>
          </VStack>
        </LayoutFooter>
      </template>
      <LayoutContent ref="viewport" :padding="0" label="Studio AI conversation" :xstyle="{maxHeight: 720}">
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
      </LayoutContent>
    </Layout>
  </Card>
</template>
