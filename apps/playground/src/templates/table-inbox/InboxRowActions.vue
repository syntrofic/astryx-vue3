<script setup lang="ts">
import {computed, h} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useContainerReveal} from '@syntrofic/core/composables';
import type {Conversation} from './inboxData';
import {inboxIcons, ROW_ACTIONS, NARROW_ROW_ACTIONS} from './inboxIcons';
import {useInboxActions} from './useInboxActions';

const props = defineProps<{item: Conversation; narrow: boolean; noHover: boolean}>();
const {runAction, Confirmation} = useInboxActions();
const reveal = useContainerReveal();
const actions = computed(() => props.narrow ? NARROW_ROW_ACTIONS : ROW_ACTIONS);
</script>

<template>
  <HStack :gap="1" :height="28" v-align="center" h-align="end">
    <HStack v-bind="reveal.getContentRevealProps()"
      :gap="0.5" v-align="center" h-align="end" :class="{'inbox-row-actions--claim': !noHover}">
      <IconButton v-for="action in actions" :key="action.id" :label="action.label + ' — ' + item.subject"
        :icon="h(Icon, {icon: action.icon, size: 'sm', class: action.id === 'reply' ? 'inbox-directional-icon' : undefined})"
        :tooltip="action.label" variant="ghost" size="sm" @click="runAction(action.id, item)" />
    </HStack>
    <StackItem size="fill">
      <HStack v-bind="noHover ? reveal.getContentRevealProps({isRevealInverted: true}) : {}" class="inbox-received-date"
        :gap="1" v-align="center" h-align="end">
        <Icon v-if="item.attachments.length" :icon="inboxIcons.attach" color="gray" label="Has attachments" size="sm" />
        <Text color="secondary" justify="end" has-tabular-numbers :max-lines="1" :has-truncate-tooltip="false"
          :weight="item.isUnread ? 'semibold' : 'normal'">{{ item.receivedAt }}</Text>
      </HStack>
    </StackItem>
    <Confirmation />
  </HStack>
</template>

<style scoped>
.inbox-row-actions--claim {flex-basis: 100%; flex-shrink: 0;}
.inbox-received-date {overflow: hidden;}
</style>
