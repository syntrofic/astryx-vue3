<script setup lang="ts">
import {computed, h} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {Collapsible, CollapsibleGroup} from '@syntrofic/core/Collapsible';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Token} from '@syntrofic/core/Token';
import {Toolbar} from '@syntrofic/core/Toolbar';
import InboxAttachmentStrip from './InboxAttachmentStrip.vue';
import {PRIORITY_COLOR, PRIORITY_LABEL, threadMessages, type Conversation} from './inboxData';
import {inboxIcons, THREAD_ACTIONS} from './inboxIcons';
import {useInboxActions} from './useInboxActions';

const props = defineProps<{item: Conversation; fullWidth?: boolean}>();
const emit = defineEmits<{close: []; reply: [all: boolean]}>();
const messages = computed(() => threadMessages(props.item));
const {runAction, Confirmation} = useInboxActions();
</script>

<template>
  <VStack height="100%" class="inbox-thread">
    <template v-if="fullWidth">
      <Toolbar label="Conversation">
        <template #start>
          <Button label="Inbox" variant="ghost" @click="emit('close')">
            <template #icon><Icon :icon="inboxIcons.back" size="sm" class="inbox-directional-icon" /></template>
          </Button>
        </template>
        <template #end>
          <IconButton v-for="action in THREAD_ACTIONS" :key="action.id" :label="`${action.label} — ${item.subject}`"
            :icon="h(Icon, {icon: action.icon, size: 'sm'})" :tooltip="action.label" variant="ghost"
            @click="runAction(action.id, item)" />
        </template>
      </Toolbar>
      <VStack :padding-block-end="3">
        <Heading :level="3" :accessibility-level="2" :max-lines="2" has-truncate-tooltip>{{ item.subject }}</Heading>
      </VStack>
    </template>
    <VStack v-else :padding-block-start="4" :padding-inline-start="3" :padding-inline-end="2">
      <Toolbar label="Conversation">
        <template #start>
          <Heading :level="2" :max-lines="2" has-truncate-tooltip>{{ item.subject }}</Heading>
        </template>
        <template #end>
          <IconButton v-for="action in THREAD_ACTIONS" :key="action.id" :label="`${action.label} — ${item.subject}`"
            :icon="h(Icon, {icon: action.icon, size: 'sm'})" :tooltip="action.label" variant="ghost"
            @click="runAction(action.id, item)" />
          <IconButton label="Close conversation" tooltip="Close" variant="ghost"
            :icon="h(Icon, {icon: inboxIcons.close, size: 'sm'})" @click="emit('close')" />
        </template>
      </Toolbar>
    </VStack>

    <StackItem size="fill" class="inbox-thread__body">
      <VStack :gap="4" height="100%" is-scrollable :padding-inline="fullWidth ? 0 : 6"
        :padding-block-start="0" :padding-block-end="fullWidth ? 0 : 6">
        <HStack :gap="2" v-align="center" wrap="wrap">
          <Token v-if="item.priority !== 'normal'" size="sm" :color="PRIORITY_COLOR[item.priority]"
            :label="PRIORITY_LABEL[item.priority]" />
          <Token v-for="tag in item.tags" :key="tag" :label="tag" size="sm" />
        </HStack>

        <VStack :gap="2">
          <CollapsibleGroup :key="item.id" type="multiple" density="spacious" :default-value="[item.id]">
            <Collapsible v-for="message in messages" :key="message.id" :value="message.id">
              <template #trigger>
                <HStack :gap="3" :padding-inline-end="2" v-align="center">
                  <Avatar :name="message.sender" :tooltip="false" />
                  <StackItem size="fill">
                    <VStack :gap="0.5">
                      <Text weight="semibold" :max-lines="1">{{ message.sender }}</Text>
                      <Text type="supporting" color="secondary" :max-lines="1">{{ message.senderEmail }}</Text>
                    </VStack>
                  </StackItem>
                  <Text type="supporting" color="secondary">{{ message.receivedFull }}</Text>
                </HStack>
              </template>
              <HStack :gap="3">
                <span class="inbox-thread__gutter" aria-hidden="true" />
                <StackItem size="fill">
                  <VStack :gap="3" :max-width="680">
                    <Text v-for="(paragraph, index) in message.body" :key="index">{{ paragraph }}</Text>
                    <InboxAttachmentStrip v-if="message.attachments?.length" :attachments="message.attachments" />
                  </VStack>
                </StackItem>
              </HStack>
            </Collapsible>
          </CollapsibleGroup>
        </VStack>

        <HStack :gap="3">
          <span class="inbox-thread__gutter" aria-hidden="true" />
          <HStack :gap="2">
            <Button label="Reply" variant="primary" @click="emit('reply', false)">
              <template #icon><Icon :icon="inboxIcons.reply" size="sm" class="inbox-directional-icon" /></template>
            </Button>
            <Button label="Reply all" variant="secondary" @click="emit('reply', true)">
              <template #icon><Icon :icon="inboxIcons.replyAll" size="sm" /></template>
            </Button>
          </HStack>
        </HStack>
      </VStack>
    </StackItem>
    <Confirmation />
  </VStack>
</template>

<style scoped>
.inbox-thread,
.inbox-thread__body {
  min-inline-size: 0;
  min-block-size: 0;
}

.inbox-thread__gutter {
  flex: 0 0 36px;
}
</style>
