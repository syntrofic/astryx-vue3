<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {AppShell} from '@syntrofic/core/AppShell';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutFooter} from '@syntrofic/core/Layout';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {useToast} from '@syntrofic/core/Toast';
import {MESSAGES, SELECTED_CHAT, WORKSPACES} from '../shared/shellData';
import {shellIcon} from '../shared/shellIcons';
import ConversationRow from './ConversationRow.vue';

const resize = {defaultWidth: 300, minWidth: 220, maxWidth: 420};
const selected = ref<string>(SELECTED_CHAT);
const toDelete = ref<string | null>(null);
const toast = useToast();
const commands = [
  {label: 'New chat', icon: 'AddIcon'},
  {label: 'Search', icon: 'SearchIcon'},
  {label: 'Library', icon: 'BookIcon'},
];
const account = [
  {label: 'Settings', icon: 'SettingsIcon'},
  {label: 'Sarah Chen', icon: 'UserCircleIcon'},
];

function demoAction(verb: string, label: string): void {
  toast({body: `Demo: ${label} would be ${verb} here`, uniqueID: `${verb}-${label}`});
}
function confirmDelete(): void {
  if (toDelete.value != null) demoAction('deleted', toDelete.value);
  toDelete.value = null;
}
</script>

<template>
  <div class="shell-side-nav">
    <AppShell :content-padding="0">
      <template #sideNav>
        <SideNav collapsible :resizable="resize">
          <template #header>
            <SideNavHeading heading="AI Assistant">
              <template #icon>
                <NavIcon><Icon :icon="shellIcon('SparklesIcon')" size="sm" /></NavIcon>
              </template>
            </SideNavHeading>
          </template>
          <template #footer>
            <SideNavSection title="Account" is-header-hidden>
              <SideNavItem v-for="item in account" :key="item.label" :label="item.label"
                @click="demoAction('opened', item.label)">
                <template #icon><Icon :icon="shellIcon(item.icon)" /></template>
              </SideNavItem>
            </SideNavSection>
          </template>
          <SideNavSection title="Menu" is-header-hidden>
            <SideNavItem v-for="item in commands" :key="item.label" :label="item.label"
              @click="demoAction('opened', item.label)">
              <template #icon><Icon :icon="shellIcon(item.icon)" /></template>
            </SideNavItem>
          </SideNavSection>
          <Divider />
          <SideNavSection title="Workspaces" is-header-hidden>
            <SideNavItem v-for="workspace in WORKSPACES" :key="workspace.name" :label="workspace.name"
              :collapsible="{defaultIsCollapsed: false}">
              <template #icon><Icon :icon="shellIcon(workspace.icon)" /></template>
              <VStack :gap="0.5">
                <ConversationRow v-for="chat in workspace.chats" :key="chat.label"
                  :label="chat.label" :status="chat.status" :status-label="chat.statusLabel"
                  :is-selected="selected === chat.label"
                  @select="selected = $event"
                  @action="demoAction" @delete="toDelete = $event" />
              </VStack>
            </SideNavItem>
          </SideNavSection>
        </SideNav>
      </template>
      <Layout height="fill" :content-width="768">
        <template #content>
          <LayoutContent :padding="6">
            <VStack :gap="5" :aria-label="selected">
              <HStack v-for="(message, index) in MESSAGES" :key="index"
                :h-align="message.role === 'assistant' ? 'start' : 'end'">
                <Card variant="muted" :padding="0" :width="message.width" :height="message.height" />
              </HStack>
            </VStack>
          </LayoutContent>
        </template>
        <template #footer>
          <LayoutFooter><Card variant="muted" :padding="0" width="100%" :height="56" /></LayoutFooter>
        </template>
      </Layout>
    </AppShell>
    <AlertDialog :is-open="toDelete !== null" :title="`Delete ${toDelete ?? ''}?`"
      description="This demo won't delete anything." action-label="Delete"
      :on-action="confirmDelete" :on-open-change="open => { if (!open) toDelete = null; }" />
  </div>
</template>

<style scoped>
.shell-side-nav { block-size: 100%; }
</style>
