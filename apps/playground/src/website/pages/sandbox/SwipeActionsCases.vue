<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, h, ref} from 'vue';
import {createSwipe} from '@syntrofic/core';
import {Avatar} from '@syntrofic/core/Avatar';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {Theme} from '@syntrofic/core/theme';
import {SITE_THEMES} from '../../data/themes';
import {shellIcon} from '../../../templates/shared/shellIcons';

const props = defineProps<{caseId?: string}>();
const messages = [
  ['Ana Ruiz', 'Design review moved to Thursday', '9:41', true],
  ['Build bot', 'Nightly build passed', '8:15', false],
  ['Kenji Mori', 'Photos from the offsite', 'Yesterday', true],
  ['Priya Shah', 'Lunch on Friday?', 'Yesterday', false],
  ['Calendar', 'Reminder: 1:1 at 3 PM', 'Mon', true],
  ['Leo Martin', 'Re: the onboarding guide', 'Mon', false],
  ['Support', 'Your request was closed', 'Sun', false],
  ['Mia Chen', 'Slides for tomorrow', 'Sat', true],
  ['Omar Haddad', 'Trip itinerary', 'Fri', false],
  ['Newsletter', 'This week in design systems', 'Fri', false],
  ['Sofia Rossi', 'Feedback on the prototype', 'Thu', true],
  ['Jonas Berg', 'Invoice for October', 'Wed', false],
].map(([sender, subject, time, unread], index) => ({
  id: index + 1, sender: String(sender), subject: String(subject), time: String(time), unread: Boolean(unread),
}));
const rows = ref(messages);
const theme = ref('neutral');
const mode = ref<'light' | 'dark'>('light');
const themes = computed(() => ({name: theme.value, __built: true, tokens: {}}));
function toggleRead(id: unknown): void {
  rows.value = rows.value.map(row => row.id === id ? {...row, unread: !row.unread} : row);
}
function swipes(unread: boolean) {
  function remove({itemKey}: {itemKey: unknown}) {
    rows.value = rows.value.filter(row => row.id !== itemKey);
  }
  const read = {
    id: 'read', label: unread ? 'Read' : 'Unread', icon: h(Icon, {icon: shellIcon('MailIcon'), size: 'sm'}),
    onActivate: ({itemKey}: {itemKey: unknown}) => toggleRead(itemKey),
  };
  const deleted = {
    id: 'delete', label: 'Delete', icon: h(Icon, {icon: shellIcon('DeleteIcon'), size: 'sm'}),
    variant: 'destructive' as const, hasRemoval: true, onActivate: remove,
  };
  if (props.caseId === 'commit') {
    return createSwipe({trailing: [{...deleted, label: 'Dismiss'}], swipeBehavior: 'commit'});
  }
  const archive = {
    id: 'archive', label: 'Archive', icon: h(Icon, {icon: shellIcon('FolderIcon'), size: 'sm'}),
    variant: 'neutral' as const, hasRemoval: true, onActivate: remove,
  };
  return createSwipe({leading: [read], trailing: props.caseId === 'one-entry' ? [deleted] : [archive, deleted]});
}
const unreadSwipe = computed(() => swipes(true));
const readSwipe = computed(() => swipes(false));
</script>

<template>
  <VStack :gap="4" :padding="4">
    <Heading :level="1">Swipe actions cases</Heading>
    <nav aria-label="Swipe cases" class="case-links">
      <a v-for="item in ['mail','one-entry','commit']" :key="item"
        :href="`#/sandbox/pages/swipe-actions-cases?case=${item}`"
        :aria-current="item === (caseId || 'mail') ? 'page' : undefined">{{ item }}</a>
    </nav>
    <label>Theme
      <select v-model="theme"><option v-for="item in SITE_THEMES" :key="item.name" :value="item.name">{{ item.displayName }}</option></select>
    </label>
    <Button :label="mode === 'light' ? 'Dark mode' : 'Light mode'" variant="ghost" @click="mode = mode === 'light' ? 'dark' : 'light'" />
    <Theme :theme="themes" :mode="mode">
      <List has-dividers>
        <ListItem v-for="row in rows" :key="row.id" :item-key="row.id" :label="row.sender" :description="row.subject"
          :swipe="row.unread ? unreadSwipe : readSwipe" @click="toggleRead(row.id)">
          <template #start><Avatar :name="row.sender" /></template>
          <template #end><Text :color="row.unread ? 'primary' : 'secondary'">{{ row.time }}</Text></template>
        </ListItem>
        <ListItem v-if="!rows.length" label="No messages left" />
      </List>
    </Theme>
    <Button label="Restore the messages" variant="secondary" @click="rows = messages" />
  </VStack>
</template>

<style scoped>
.case-links { display: flex; flex-wrap: wrap; gap: var(--spacing-2); }
.case-links a { text-decoration: underline; }
</style>
