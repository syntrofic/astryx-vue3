<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, nextTick, onBeforeUnmount, ref, useId, useTemplateRef, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {getCategorizedColorTokens} from './colorCategories';
import type {Mode, RampSeed} from './colorMath';
import type {SnapAuditEntry, TokenDiff} from './themeAudit';
import {countOverrides, serializeAsTokensBlock, type OverridesAction, type OverridesMap, type SerializeContext} from './themeOverrides';
import ThemeTokenRow from './ThemeTokenRow.vue';

const props = defineProps<{
  themeName: string; snap: SnapAuditEntry[]; diff: TokenDiff; rampSeeds: RampSeed[];
  overrides: OverridesMap; context: SerializeContext;
}>();
const emit = defineEmits<{edit: [action: OverridesAction]}>();
const open = ref(false);
const mode = ref<Mode>('light');
const copied = ref(false);
const drawerId = useId();
const toggleButton = useTemplateRef<HTMLButtonElement>('toggleButton');
const closeButton = useTemplateRef<HTMLButtonElement>('closeButton');
const overrideCount = computed(() => countOverrides(props.overrides));
const tokenDefaults = computed(() => Object.fromEntries(props.diff.entries.map(entry => [entry.name, entry.defaultValue])));
const categories = computed(() => {
  const byName = new Map(props.snap.map(entry => [entry.name, entry]));
  const known = new Set([...byName.keys(), ...props.diff.entries.map(entry => entry.name)]);
  return getCategorizedColorTokens(known).map(({category, tokens}) => ({
    category,
    tokens: tokens.flatMap(token => {
      const entry = byName.get(token);
      return entry ? [entry] : [];
    }),
  })).filter(category => category.tokens.length);
});
let copyTimer: ReturnType<typeof setTimeout> | undefined;
let copyVersion = 0;

function setOpen(value: boolean) {
  open.value = value;
  void nextTick(() => value ? closeButton.value?.focus() : toggleButton.value?.focus());
}

function clearConfirmation() {
  clearTimeout(copyTimer);
  copied.value = false;
  copyVersion++;
}

watch(() => props.overrides, clearConfirmation);
onBeforeUnmount(clearConfirmation);

async function copySnippet() {
  if (!overrideCount.value) return;
  const version = ++copyVersion;
  const count = overrideCount.value;
  const filePath = `packages/themes/${props.themeName}/src/${props.themeName}Theme.ts`;
  const snippet = [
    `Apply the following ${count} token override${count === 1 ? '' : 's'} to ${filePath}.`,
    '',
    'Rules:',
    `- Locate the \`defineTheme(...)\` call and find the existing \`tokens: { ... }\` block inside it.`,
    `- For each entry below, find a line whose key matches the token name and replace its value with the value below. Preserve indentation, quote style, and trailing comma. Replace any existing trailing inline comment with the annotation comment provided.`,
    `- If a token is not present, insert a new line at the bottom of the \`tokens\` block (just before the closing \`}\`) using the same indentation and quote style as sibling entries.`,
    `- For \`--color-syntax-*\` entries: prefer to update the \`defineSyntaxTheme({ tokens: { ... } })\` block instead. Strip the \`--color-syntax-\` prefix to get the key name (e.g. \`--color-syntax-keyword\` → \`keyword\`). Only fall back to inserting them as direct \`--color-syntax-*\` tokens inside \`defineTheme.tokens\` if no \`defineSyntaxTheme\` block exists.`,
    `- Do not modify any other tokens, comments, or surrounding code.`,
    '',
    serializeAsTokensBlock(props.overrides, props.context),
  ].join('\n');
  try {
    await navigator.clipboard.writeText(snippet);
    if (version !== copyVersion) return;
    copied.value = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copied.value = false; }, 1800);
  } catch {
    // Clipboard availability follows the browser's permission and focus.
  }
}
</script>

<template>
  <div class="theme-audit">
    <button ref="toggleButton" type="button" class="theme-audit__toggle" :data-open="open"
      :aria-expanded="open" :aria-controls="drawerId" @click="setOpen(!open)">
      Tokens <span v-if="overrideCount" title="Pending edits">{{ overrideCount }}</span>
    </button>
    <aside :id="drawerId" class="theme-audit__drawer" :data-open="open" :aria-hidden="!open"
      :inert="!open" aria-label="Theme token audit">
      <header class="theme-audit__header">
        <div>
          <h2>Tokens · {{ themeName }}</h2>
          <button ref="closeButton" type="button" aria-label="Close audit panel" @click="setOpen(false)">×</button>
        </div>
        <p>Reassign any token to a tonal-ramp step. Pending edits collect below. Copy the snippet to apply them to the theme source.</p>
      </header>
      <div class="theme-audit__mode">
        <button v-for="choice in (['light', 'dark'] as const)" :key="choice" :aria-pressed="choice === mode" type="button"
          @click="mode = choice">{{ choice === 'light' ? 'Light' : 'Dark' }}</button>
      </div>
      <div class="theme-audit__body">
        <div v-for="{category, tokens} in categories" :key="category">
          <h3>{{ category }}</h3>
          <ThemeTokenRow v-for="snapEntry in tokens" :key="snapEntry.name"
            :snap="snapEntry" :default-value="tokenDefaults[snapEntry.name]" :mode="mode" :ramp-seeds="rampSeeds"
            :override="overrides[snapEntry.name]?.[mode]"
            @choose="override => emit('edit', {type: 'set', token: snapEntry.name, mode, override})"
            @reset="emit('edit', {type: 'clearMode', token: snapEntry.name, mode})" />
        </div>
      </div>
      <footer v-if="overrideCount" class="theme-audit__footer">
        <Text type="supporting" color="secondary" aria-live="polite">
          {{ copied ? 'Copied to clipboard' : `${overrideCount} token${overrideCount === 1 ? '' : 's'} pending` }}
        </Text>
        <HStack :gap="2">
          <Button label="Discard" variant="ghost" size="sm" :on-click="() => emit('edit', {type: 'reset'})" />
          <Button :label="`Copy snippet (${overrideCount})`" variant="primary" size="sm" :on-click="copySnippet" />
        </HStack>
      </footer>
    </aside>
  </div>
</template>

<style scoped>
.theme-audit { --drawer-width: min(520px, calc(100vw - 74px)); }
.theme-audit__toggle {
  position: fixed; top: 24px; right: 16px; z-index: 1001; display: flex; align-items: center; gap: 8px;
  padding: 8px 12px; border: 1px solid var(--color-border-emphasized); border-radius: 8px;
  background: var(--color-background-card); color: var(--color-text-primary); box-shadow: var(--shadow-med);
  font: 600 12px var(--font-family-body); letter-spacing: 0.02em; cursor: pointer; transition: right 200ms ease;
}
.theme-audit__toggle[data-open='true'] { right: calc(var(--drawer-width) + 16px); }
.theme-audit__toggle span {
  display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding-inline: 5px;
  border-radius: 9px; background: var(--color-accent); color: var(--color-on-accent); font: 700 10px var(--font-family-code);
}
.theme-audit__drawer {
  position: fixed; inset: 0 0 0 auto; display: flex; flex-direction: column; width: var(--drawer-width); z-index: 1000;
  border-left: 1px solid var(--color-border); background: var(--color-background-surface); color: var(--color-text-primary);
  transform: translateX(calc(100% + 16px)); transition: transform 220ms ease; font-family: var(--font-family-body);
}
.theme-audit__drawer[data-open='true'] { transform: none; box-shadow: var(--shadow-high); }
.theme-audit__header { display: flex; flex-direction: column; gap: 6px; padding: 16px 20px 12px; border-bottom: 1px solid var(--color-border); }
.theme-audit__header div { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.theme-audit__header h2 { margin: 0; font: 700 14px var(--font-family-heading); }
.theme-audit__header p { margin: 0; font-size: 11px; line-height: 1.5; color: var(--color-text-secondary); }
.theme-audit__header button { padding: 4px; font-size: 18px; line-height: 1; color: var(--color-text-secondary); cursor: pointer; }
.theme-audit__mode { display: flex; gap: 4px; align-items: center; padding: 8px 16px; border-bottom: 1px solid var(--color-border); }
.theme-audit__mode button {
  border: 1px solid transparent; border-radius: 6px; padding: 4px 10px; font: 600 11px var(--font-family-body);
  color: var(--color-text-secondary); cursor: pointer;
}
.theme-audit__mode button[aria-pressed='true'] { background: var(--color-background-muted); color: var(--color-text-primary); }
.theme-audit__body { flex: 1; overflow-y: auto; padding: 4px 20px 24px; }
.theme-audit__body h3 { margin: 0; padding: 14px 0 4px; color: var(--color-text-secondary); font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }
.theme-audit__footer { display: flex; gap: 12px; justify-content: space-between; align-items: center; padding: 12px 20px; border-top: 1px solid var(--color-border); background: var(--color-background-card); }
@media (max-width: 540px) {
  .theme-audit { --drawer-width: 100vw; }
  .theme-audit__toggle[data-open='true'] { visibility: hidden; }
}
@media (prefers-reduced-motion: reduce) {
  .theme-audit__drawer, .theme-audit__toggle { transition: none; }
}
</style>
