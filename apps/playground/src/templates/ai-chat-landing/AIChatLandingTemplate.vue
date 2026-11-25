<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, onBeforeUnmount, ref, shallowRef} from 'vue';
import {
  ChatComposer, ChatComposerDrawer, ChatComposerInput, ChatDictationButton,
  useChatDictation, type ChatComposerInputHandle, type ChatComposerTrigger,
} from '@syntrofic/core/Chat';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {DropdownMenu, type DropdownMenuOption} from '@syntrofic/core/DropdownMenu';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {Token} from '@syntrofic/core/Token';
import {TypeaheadItem, createStaticSource, type SearchableItem} from '@syntrofic/core/Typeahead';
import {shellIcon} from '../shared/shellIcons';
import {
  CATEGORIES, CATEGORY_SUGGESTIONS, COMMAND_ITEMS, MENTION_ITEMS, MODE_OPTIONS, TOKEN_MODES,
} from './suggestions';

const toast = useToast();
const mode = ref<string | null>('auto');
const category = ref<string | null>(null);
const isModeMenuOpen = ref(false);
const attachments = ref([
  'project_brief.pdf', 'wireframes_v2.fig', 'api_spec.yaml', 'user_research.csv',
  'brand_guidelines.pdf',
]);
const composer = shallowRef<ChatComposerInputHandle | null>(null);
const dictation = useChatDictation({inputRef: composer});
const activeMode = computed(() => MODE_OPTIONS.find(item => item.key === mode.value) ?? MODE_OPTIONS[0]);
const suggestions = computed(() => category.value == null ? [] : CATEGORY_SUGGESTIONS[category.value] ?? []);
let shouldFocusComposer = false;
let focusTimer: ReturnType<typeof setTimeout> | undefined;
onBeforeUnmount(() => clearTimeout(focusTimer));

function demo(body: string, uniqueID: string): void {
  toast({body, uniqueID});
}

function applySuggestion(prompt: string): void {
  const input = composer.value;
  if (!input) return;
  input.focus();
  const element = input.getEditableElement?.();
  if (element) element.ownerDocument.getSelection()?.selectAllChildren(element);
  input.insertText(prompt);
  mode.value = category.value;
}

function insertMention(item: SearchableItem): void {
  const input = composer.value;
  if (!input) return;
  input.focus();
  const element = input.getEditableElement?.();
  if (element) {
    const selection = element.ownerDocument.getSelection();
    selection?.selectAllChildren(element);
    selection?.collapseToEnd();
  }
  input.insertToken({value: `@${item.id}`, label: item.label, variant: 'blue'});
}

function chooseMode(key: string): void {
  const token = TOKEN_MODES[key];
  if (token === undefined) {
    mode.value = key;
    return;
  }
  shouldFocusComposer = true;
  composer.value?.focus();
  composer.value?.insertToken({value: token, label: token, variant: 'orange'});
}

function onModeMenuChange(open: boolean): void {
  isModeMenuOpen.value = open;
  if (!open && shouldFocusComposer) {
    shouldFocusComposer = false;
    clearTimeout(focusTimer);
    focusTimer = setTimeout(() => composer.value?.focus(), 50);
  }
}

function addFiles(files: File[]): void {
  attachments.value = [...attachments.value, ...files.map(file => file.name)];
}

function setCategory(value: string | null): void {
  category.value = value;
}

function triggerDescription(item: SearchableItem, key: string): string | undefined {
  const value = (item.auxiliaryData as Record<string, unknown> | undefined)?.[key];
  return typeof value === 'string' ? value : undefined;
}

const triggers: ChatComposerTrigger[] = [
  {
    character: '@',
    searchSource: createStaticSource(MENTION_ITEMS),
    renderItem: item => h(TypeaheadItem, {item, description: triggerDescription(item, 'role')}),
    onSelect: item => ({value: `@${item.id}`, label: item.label, variant: 'blue'}),
  },
  {
    character: '/',
    searchSource: createStaticSource(COMMAND_ITEMS),
    renderItem: item => h(TypeaheadItem, {item, description: triggerDescription(item, 'description')}),
    onSelect: item => ({value: `/${item.label}`, label: `/${item.label}`, variant: 'yellow'}),
  },
];
const references: DropdownMenuOption[] = MENTION_ITEMS.map(item => ({
  label: item.label,
  description: item.auxiliaryData?.role,
  onClick: () => insertMention(item),
}));
const modeItems = MODE_OPTIONS.flatMap<DropdownMenuOption>(option => {
  const item = {label: option.label, icon: shellIcon(option.icon), onClick: () => chooseMode(option.key)};
  return option.key === 'sensitive' ? [{type: 'divider'}, item] : [item];
});
const settings: DropdownMenuOption[] = [
  {label: 'Preferences', onClick: () => demo('Demo: preferences would open here', 'preferences')},
  {label: 'Keyboard shortcuts', onClick: () => demo('Demo: the keyboard shortcuts would open here', 'shortcuts')},
  {label: 'About', onClick: () => demo('Demo: details about the assistant would open here', 'about')},
];
const referenceButton = {
  label: 'Reference', variant: 'ghost', size: 'sm', isIconOnly: true,
  icon: shellIcon('MentionIcon'),
} as const;
const settingsButton = {
  label: 'Settings', variant: 'ghost', size: 'md', icon: shellIcon('SettingsIcon'),
} as const;
</script>

<template>
  <Layout height="fill" :content-width="720" :padding="6">
    <template #content>
      <LayoutContent role="main">
        <VStack :gap="8" v-align="center" style="min-height: 100%">
          <VStack :gap="1">
            <HStack :gap="2" v-align="center">
              <Icon :icon="shellIcon('SparklesIcon')" size="md" color="accent" />
              <Text type="large" as="h2">Hi, Andrew</Text>
            </HStack>
            <Text type="display-2" as="h1">Where should we start?</Text>
          </VStack>

          <ChatComposer placeholder="Ask anything" :on-submit="() => demo('Demo: the message would be sent here', 'send')">
            <template #input>
              <ChatComposerInput ref="composer" :triggers="triggers" :on-files="addFiles" :style="{minHeight: '84px'}" />
            </template>
            <template v-if="attachments.length > 0" #drawer>
              <ChatComposerDrawer :count="attachments.length">
                <Token
                  v-for="(name, index) in attachments"
                  :key="`${name}-${index}`"
                  :label="name"
                  @remove="attachments = attachments.filter(file => file !== name)" />
              </ChatComposerDrawer>
            </template>
            <template #header-actions>
              <DropdownMenu :button="referenceButton" :has-chevron="false" :menu-width="240" :items="references" />
            </template>
            <template #footer-actions>
              <DropdownMenu
                :button="{label: activeMode.label, variant: 'ghost', size: 'md', icon: shellIcon(activeMode.icon)}"
                :menu-width="200"
                :is-menu-open="isModeMenuOpen"
                :items="modeItems"
                @open-change="onModeMenuChange" />
              <DropdownMenu :button="settingsButton" :menu-width="200" :items="settings" />
            </template>
            <template #send-actions><ChatDictationButton :dictation="dictation" /></template>
          </ChatComposer>

          <VStack :gap="6" style="padding-inline: var(--spacing-3)">
            <ToggleButtonGroup label="Category" :value="category" size="lg" :on-change="setCategory">
              <ToggleButton v-for="option in CATEGORIES" :key="option.key" :value="option.key" :label="option.label">
                <template #icon><Icon :icon="shellIcon(option.icon)" size="sm" /></template>
              </ToggleButton>
            </ToggleButtonGroup>
            <Grid v-if="suggestions.length > 0" :columns="{minWidth: 280}" :gap="3">
              <ClickableCard
                v-for="suggestion in suggestions"
                :key="suggestion.heading"
                :label="suggestion.heading"
                :padding="3"
                variant="muted"
                @click="applySuggestion(suggestion.prompt)">
                <VStack :gap="0.5">
                  <Heading :level="4">{{ suggestion.heading }}</Heading>
                  <Text type="body" color="secondary" size="xsm">{{ suggestion.body }}</Text>
                </VStack>
              </ClickableCard>
            </Grid>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>
