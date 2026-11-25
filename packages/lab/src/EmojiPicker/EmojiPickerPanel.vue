<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {getTestId} from '../internal/testId';
import {computed, h, onMounted, ref, shallowRef, useId, watch} from 'vue';
import {Center} from '@syntrofic/core/Center';
import {useAnnounce, useGridFocus} from '@syntrofic/core/hooks';
import {Icon} from '@syntrofic/core/Icon';
import {useTranslator} from '@syntrofic/core/i18n';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
import {Spinner} from '@syntrofic/core/Spinner';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {isImeKeyEvent, themeProps, toStyle} from '@syntrofic/core/utils';
import type {EmojiCategory, EmojiOption, EmojiPickerProps} from './EmojiPicker.types';
import {bundledLabelKeys, DEFAULT_FREQUENT_EMOJIS, emojiColumns, emojiRows, loadEmojiCategories, matchesWords} from './emojiPickerOptions';

type Section = {key: string; label: string; emojis: readonly EmojiOption[]};
const props = withDefaults(defineProps<EmojiPickerProps & {chatOptions?: readonly EmojiOption[]}>(), {
  height: 'calc(var(--spacing-8) * 10)',
  hasAutoFocus: false,
});
const t = useTranslator();
const announce = useAnnounce();
const baseId = useId();
const root = ref<HTMLDivElement | null>(null);
const searchRef = ref<InstanceType<typeof TextInput> | null>(null);
const query = ref('');
const preview = shallowRef<EmojiOption | null>(null);
const mounted = ref(false);
const loaded = shallowRef<readonly EmojiCategory[] | 'loading' | 'failed'>('loading');
const chat = computed(() => props.chatOptions !== undefined);
const rootBindings = computed(() => themeProps(chat.value ? 'chat-emoji-picker' : 'emoji-picker'));
const label = computed(() => props.label ?? t('@astryx.emojiPicker.label'));
const searchLabel = computed(() => props.searchLabel ?? t('@astryx.emojiPicker.searchLabel'));
const searchIcon = () => h(Icon, {icon: 'search', size: 'sm', color: 'secondary'});
const words = computed(() => query.value.toLowerCase().split(/\s+/).filter(Boolean));
const categories = computed(() => props.categories ?? loaded.value);
const isLoading = computed(() => !chat.value && categories.value === 'loading');
const frequent = computed(() => props.frequentEmojis ?? DEFAULT_FREQUENT_EMOJIS);

onMounted(() => { mounted.value = true; });
watch(() => mounted.value && !chat.value && props.categories == null, (load, _old, cleanup) => {
  if (!load || typeof loaded.value !== 'string') return;
  let current = true;
  cleanup(() => { current = false; });
  loaded.value = 'loading';
  void loadEmojiCategories().then(data => {
    if (current) loaded.value = data;
  }, () => {
    if (current) loaded.value = 'failed';
  });
});

const sections = computed<Section[]>(() => {
  const groups = typeof categories.value === 'string' ? [] : categories.value;
  if (!words.value.length) {
    return [
      ...(frequent.value.length ? [{key: 'frequent', label: t('@astryx.emojiPicker.frequentlyUsed'), emojis: frequent.value}] : []),
      ...groups.map((group, index) => {
        const key = bundledLabelKeys.get(group);
        return {key: 'group-' + index, label: key ? t(key) : group.name, emojis: group.emojis};
      }),
    ];
  }
  const seen = new Set<string>();
  const matches = [frequent.value, ...groups.map(group => group.emojis)].flat().filter(option => {
    if (seen.has(option.emoji) || !matchesWords(option, words.value)) return false;
    seen.add(option.emoji);
    return true;
  });
  return matches.length ? [{key: 'results', label: t('@astryx.emojiPicker.searchResults'), emojis: matches}] : [];
});
const chatMatches = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return (props.chatOptions ?? []).filter(option => !needle || option.name.toLowerCase().includes(needle) || option.emoji === needle);
});
const firstMatch = computed(() => sections.value[0]?.emojis[0]);
const busy = computed(() => isLoading.value && (!words.value.length || !sections.value.length));
const status = computed(() => {
  if (!words.value.length && categories.value === 'failed') return t('@astryx.emojiPicker.loadFailed');
  if (!isLoading.value && words.value.length && !sections.value.length) {
    return t('@astryx.emojiPicker.noResults', {query: query.value.trim()});
  }
  return null;
});
const busyLabel = computed(() => busy.value ? t('@astryx.emojiPicker.loading') : null);
let lastAnnounced: string | null = null;
watch([root, busyLabel], ([element, message]) => {
  if (!element || message === lastAnnounced) return;
  lastAnnounced = message;
  if (message && element.ownerDocument.readyState === 'complete') announce(message, 'polite');
}, {flush: 'post'});

const {gridRef, handleKeyDown, handleFocus, focusFirst} = useGridFocus<HTMLDivElement>(() => ({
  columns: emojiColumns,
  ...(chat.value ? {} : {
    cellSelector: '[role="gridcell"]',
    isCellFocusable: (cell: HTMLElement) => cell.querySelector('button') !== null,
    getFocusTarget: (cell: HTMLElement) => cell.querySelector<HTMLButtonElement>('button'),
    hasRovingTabIndex: true,
    onNavigateBefore: (_column: number, offset: number) => {
      if (offset === emojiColumns) searchRef.value?.focus();
    },
  }),
}));
function updateQuery(value: string) {
  query.value = value;
  preview.value = null;
}
function pick(option: EmojiOption) { props.onSelect(option.emoji, option); }
function handleEnter() {
  if (words.value.length && firstMatch.value) pick(firstMatch.value);
}
function handleSearchKey(event: KeyboardEvent) {
  if (event.key !== 'ArrowDown' || isImeKeyEvent(event) || !firstMatch.value) return;
  event.preventDefault();
  focusFirst();
}
defineExpose({el: root, reset: () => updateQuery('')});
</script>

<template>
  <div ref="root" v-bind="rootBindings"
    :class="[className, chat ? 'astryx-chat-emoji-picker__panel' : 'astryx-emoji-picker__panel']"
    :style="[toStyle(xstyle), style]" :data-testid="getTestId($props)">
    <TextInput v-if="chat" :label="searchLabel" :placeholder="searchLabel" :value="query"
      size="sm" is-label-hidden has-clear @update:value="updateQuery" />
    <div v-else class="astryx-emoji-picker__search">
      <TextInput ref="searchRef" :label="searchLabel" :placeholder="searchLabel" :value="query"
        :has-auto-focus="hasAutoFocus" :start-icon="searchIcon()"
        is-label-hidden has-clear @update:value="updateQuery" :on-enter="handleEnter" :on-key-down="handleSearchKey" />
    </div>
    <template v-if="chat">
      <div v-if="!chatMatches.length" class="astryx-chat-emoji-picker__empty">No emoji match “{{ query.trim() }}”.</div>
      <div v-else ref="gridRef" role="group" aria-label="Emoji" class="astryx-chat-emoji-picker__grid" @keydown="handleKeyDown">
        <button v-for="option in chatMatches" :key="option.emoji" type="button" class="astryx-emoji-picker__cell astryx-chat-emoji-picker__cell"
          :data-emoji="option.emoji" :aria-label="`React with ${option.name}`" @click="pick(option)">
          <span aria-hidden="true">{{ option.emoji }}</span>
        </button>
      </div>
    </template>
    <template v-else>
      <ScrollableArea :label="label" :height="height" overscroll="contain">
        <div ref="gridRef" class="astryx-emoji-picker__groups" @keydown="handleKeyDown" @focusin="handleFocus" @mouseleave="preview = null">
          <VStack v-for="(section, sectionIndex) in sections" :key="section.key" :gap="1" width="100%">
            <HStack :padding-inline="3" :padding-block="1" class="astryx-emoji-picker__heading">
              <Text :id="`${baseId}-group-${sectionIndex}`" type="label">{{ section.label }}</Text>
            </HStack>
            <VStack role="grid" :aria-labelledby="`${baseId}-group-${sectionIndex}`" :gap="0.5" width="100%" :padding-inline="3">
              <div v-for="(row, index) in emojiRows(section.emojis)" :key="index" role="row" class="astryx-emoji-picker__row">
                <div v-for="(option, column) in row" :key="option?.emoji ?? column" role="gridcell" class="astryx-emoji-picker__grid-cell">
                  <button v-if="option" type="button" class="astryx-emoji-picker__cell" :aria-label="option.name"
                    @click="pick(option)" @focus="preview = option" @mouseenter="preview = option">
                    <span aria-hidden="true">{{ option.emoji }}</span>
                  </button>
                </div>
              </div>
            </VStack>
          </VStack>
          <Center v-if="busy">
            <span class="astryx-emoji-picker__loading">
              <Spinner size="sm" aria-hidden="true" />
              <Text type="body" weight="bold">{{ busyLabel }}</Text>
            </span>
          </Center>
          <HStack role="status" aria-atomic="true" :padding-inline="3" data-emoji-picker-search-status="true">
            <Text v-if="status" type="supporting" color="secondary">{{ status }}</Text>
          </HStack>
        </div>
      </ScrollableArea>
      <HStack :gap="2" align="center" :padding-inline="3" :padding-block-end="2" class="astryx-emoji-picker__preview" aria-hidden="true">
        <span v-if="preview" class="astryx-emoji-picker__preview-emoji">{{ preview.emoji }}</span>
        <Text type="supporting" color="secondary" :max-lines="1">{{ preview?.name ?? label }}</Text>
      </HStack>
    </template>
  </div>
</template>

<style>
@layer astryx-base {
  .astryx-emoji-picker__panel,
  .astryx-chat-emoji-picker__panel {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2);
    box-sizing: border-box;
  }
  .astryx-emoji-picker__panel { width: 100%; padding-block-start: var(--spacing-3); }
  .astryx-emoji-picker__search { box-sizing: border-box; width: 100%; padding-inline: var(--spacing-3); }
  .astryx-emoji-picker__groups { display: flex; flex-direction: column; gap: var(--spacing-3); width: 100%; }
  .astryx-emoji-picker__heading {
    position: sticky;
    inset-block-start: 0;
    z-index: 1;
    background-color: var(--color-background-popover);
  }
  .astryx-emoji-picker__row { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); column-gap: var(--spacing-0-5); }
  .astryx-emoji-picker__grid-cell { display: flex; min-width: 0; }
  .astryx-emoji-picker__cell {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: 1;
    padding: 0;
    border-style: none;
    border-radius: var(--radius-inner);
    background-color: transparent;
    cursor: pointer;
    font-size: var(--text-large-size);
    line-height: 1;
    outline-offset: 0;
    transition: background-color var(--duration-fast) var(--ease-standard);
  }
  .astryx-emoji-picker__cell:focus-visible {
    outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color);
    outline-offset: -2px;
  }
  @media (hover: hover) {
    .astryx-emoji-picker__cell:hover:where(:not(:disabled, [aria-disabled='true'])) { background-color: var(--color-overlay-hover); }
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-emoji-picker__cell { transition-duration: 0s; }
  }
  .astryx-emoji-picker__preview { min-height: var(--spacing-8); }
  .astryx-emoji-picker__preview-emoji { font-size: var(--text-large-size); line-height: 1; }
  .astryx-emoji-picker__loading { display: inline-flex; flex-direction: column; align-items: center; gap: var(--spacing-2); }
  .astryx-chat-emoji-picker__panel { width: 280px; }
  .astryx-chat-emoji-picker__grid {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: var(--spacing-0-5);
  }
  .astryx-chat-emoji-picker__cell { width: 32px; height: 32px; font-size: 18px; line-height: var(--text-body-leading); }
  .astryx-chat-emoji-picker__cell:is(:disabled, [aria-disabled='true']) { cursor: default; }
  .astryx-chat-emoji-picker__empty {
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-1);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    color: var(--color-text-secondary);
  }
}
</style>
