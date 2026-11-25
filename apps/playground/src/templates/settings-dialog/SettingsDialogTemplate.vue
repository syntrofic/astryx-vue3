<script setup lang="ts">
import {computed, nextTick, reactive, ref, useId} from 'vue';
import {AlertDialog} from '@syntrofic/core/AlertDialog';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Dialog} from '@syntrofic/core/Dialog';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {Kbd} from '@syntrofic/core/Kbd';
import {List, ListItem} from '@syntrofic/core/List';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Selector} from '@syntrofic/core/Selector';
import {SideNav, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {Switch} from '@syntrofic/core/Switch';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {Theme} from '@syntrofic/core/theme';
import {themeName} from '@syntrofic/theme-neutral';
import '@syntrofic/theme-neutral/theme.css';
import type {DefinedTheme} from '@syntrofic/core/theme';
import {useToast} from '@syntrofic/core/Toast';
import {Token} from '@syntrofic/core/Token';
import {settingsOutlineIcons} from '../shared/settingsIcons';
import {fonts, initialSettings, panelCards, panelGroups, searchCatalog, shortcuts, themes} from './settingsData';

type CardRow = {
  title: string;
  icon?: string;
  description?: string;
  badges: string[];
  kind?: string;
  key?: string;
  label?: string;
  placeholder?: string;
  variant?: string;
  choices?: {value: string; label: string}[];
  actionText?: string;
};
const neutralTheme: DefinedTheme = {name: themeName, tokens: {}, __built: true};
const cards: Record<string, {title?: string; rows: CardRow[]}[]> = panelCards;
const panels = panelGroups.flatMap(group => group.panels);
const settings = reactive<Record<string, string | boolean>>({...initialSettings});
const panelId = ref('profile');
const panel = computed(() => panels.find(entry => entry.id === panelId.value));
const groups = computed(() => panelId.value === 'shortcuts' ? [] : cards[panelId.value] ?? []);
const titleId = useId();
const resultsId = useId();
const query = ref('');
const highlighted = ref(0);
const results = computed(() => {
  const term = query.value.trim().toLowerCase();
  if (!term) return [];
  return searchCatalog.filter(row => {
    const label = panels.find(entry => entry.id === row.panel)?.label ?? '';
    return [row.title, row.description, label].some(text => text.toLowerCase().includes(term));
  });
});
const pane = ref<HTMLElement | null>(null);
const dialogOpen = ref(true);
const deleteOpen = ref(false);
const toast = useToast();

function setPanel(id: string | null): void {
  if (id == null) return;
  panelId.value = id;
  query.value = '';
  highlighted.value = 0;
  void nextTick(() => pane.value?.scrollTo({top: 0}));
}

function searchKey(event: KeyboardEvent): void {
  if (event.key === 'Escape' && query.value) {
    event.preventDefault();
    query.value = '';
    highlighted.value = 0;
  } else if (results.value.length && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    highlighted.value = (highlighted.value + step + results.value.length) % results.value.length;
    void nextTick(() => document.getElementById(`${resultsId}-${highlighted.value}`)
      ?.scrollIntoView({block: 'nearest'}));
  } else if (event.key === 'Enter') {
    const result = results.value[highlighted.value];
    if (result != null) {
      event.preventDefault();
      setPanel(result.panel);
    }
  }
}

function rowValue(key: string | undefined): string {
  return key == null ? '' : String(settings[key] ?? '');
}

function update(key: string | undefined, value: string | boolean | null): void {
  if (key != null && value != null) settings[key] = value;
}

function action(row: CardRow): void {
  if (row.variant === 'destructive') deleteOpen.value = true;
  else if (row.actionText) toast({body: row.actionText, uniqueID: row.title});
}

function deleteAccount(): void {
  deleteOpen.value = false;
  toast({body: 'Demo: your account would be deleted here', uniqueID: 'delete-account'});
}

type Chord = {mod?: boolean; shift?: boolean; alt?: boolean; key: string};
const overrides = reactive<Record<string, Chord | false>>({});
const recording = ref<string>();
const keyNames: Record<string, string> = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', '+': 'plus', ' ': 'space'};
function chordKeys(chord: Chord | false): string {
  if (!chord) return '';
  return [chord.mod && 'mod', chord.shift && 'shift', chord.alt && 'alt',
    keyNames[chord.key] ?? chord.key].filter(Boolean).join('+');
}
function capture(event: KeyboardEvent, id: string): void {
  if (event.key === 'Tab') return;
  event.preventDefault();
  event.stopPropagation();
  if (['Meta', 'Control', 'Alt', 'Shift'].includes(event.key)) return;
  if (event.key !== 'Escape') {
    overrides[id] = {mod: event.metaKey || event.ctrlKey, shift: event.shiftKey,
      alt: event.altKey, key: event.key.length === 1 ? event.key.toLowerCase() : event.key};
  }
  recording.value = undefined;
}
function previewModes(scheme: string): ('light' | 'dark')[] {
  return scheme === 'system' ? ['light', 'dark'] : [scheme === 'dark' ? 'dark' : 'light'];
}

const fontStack = computed(() => fonts.find(font => font.value === settings.font)?.stack);
</script>

<template>
  <div class="settings-dialog-page">
    <Button v-if="!dialogOpen" label="Open settings" @click="dialogOpen = true" />
    <Dialog v-else is-open is-inline purpose="form" :width="1120"
      max-height="min(800px, calc(100dvh - 2rem))" :padding="0" :aria-labelledby="titleId">
      <div class="settings-dialog">
        <aside class="settings-dialog__navigation">
          <div class="settings-dialog__heading-row">
            <Heading :id="titleId" :level="3" :accessibility-level="1">Settings</Heading>
            <Button label="Close settings" variant="ghost" size="sm" is-icon-only @click="dialogOpen = false">
              <template #icon><Icon icon="close" size="sm" /></template>
            </Button>
          </div>
          <TextInput
            :value="query" label="Search settings" is-label-hidden placeholder="Search settings"
            type="search" has-clear size="sm" role="combobox" aria-autocomplete="list"
            :aria-expanded="Boolean(results.length)" :aria-controls="results.length ? resultsId : undefined"
            :aria-activedescendant="results.length ? `${resultsId}-${highlighted}` : undefined"
            @update:value="query = $event; highlighted = 0" :on-key-down="searchKey" />
          <div v-if="query.trim()" class="settings-dialog__results">
            <List v-if="results.length" :id="resultsId" role="listbox" aria-label="Search results">
              <ListItem
                v-for="(item, index) in results" :id="`${resultsId}-${index}`"
                :key="item.title" :label="item.title"
                :description="`${panels.find(entry => entry.id === item.panel)?.label} · ${item.description}`"
                role="option" :aria-selected="index === highlighted" :is-selected="index === highlighted"
                @mouseenter="highlighted = index" @click="setPanel(item.panel)">
                <template #start><Icon :icon="settingsOutlineIcons[item.icon] ?? 'info'" size="sm" color="secondary" /></template>
                <template #end><Icon icon="chevronRight" size="sm" color="secondary" /></template>
              </ListItem>
            </List>
            <Text v-else type="supporting" color="secondary">No matching settings.</Text>
          </div>
          <SideNav v-else class="settings-dialog__rail">
            <SideNavSection v-for="group in panelGroups" :key="group.label" :title="group.label">
              <SideNavItem
                v-for="item in group.panels" :key="item.id" :label="item.label"
                :is-selected="panelId === item.id" @click="setPanel(item.id)">
                <template #icon><Icon :icon="settingsOutlineIcons[item.icon] ?? 'info'" size="sm" /></template>
              </SideNavItem>
            </SideNavSection>
          </SideNav>
          <TabList :value="panelId" class="settings-dialog__tabs" aria-label="Settings sections" @update:value="setPanel">
            <Tab v-for="item in panels" :key="item.id" :value="item.id" :label="item.label" />
          </TabList>
        </aside>

        <section ref="pane" class="settings-dialog__pane" :class="{'settings-dialog__pane--search': query.trim()}">
          <div v-if="panel" class="settings-dialog__title">
            <Heading :level="2">{{ panel.label }}</Heading>
            <Text type="body" color="secondary">{{ panel.description }}</Text>
          </div>
          <Card v-for="(group, index) in groups" :key="index" variant="muted" :padding="4">
            <Heading v-if="group.title" :level="3">{{ group.title }}</Heading>
            <template v-for="(row, rowIndex) in group.rows" :key="row.title">
              <Divider v-if="rowIndex > 0" />
              <div class="settings-dialog__row">
                <div class="settings-dialog__name">
                  <Icon v-if="row.icon" :icon="settingsOutlineIcons[row.icon] ?? 'info'" size="sm" color="secondary" />
                  <div class="settings-dialog__label">
                    <Text type="label">{{ row.title }}</Text>
                    <Token v-for="badge in row.badges" :key="badge" :label="badge" size="sm" />
                    <Text v-if="row.description" type="supporting" color="secondary">{{ row.description }}</Text>
                  </div>
                </div>
                <Switch v-if="row.kind === 'Switch'" :label="row.label ?? row.title" is-label-hidden
                  :value="Boolean(settings[row.key ?? ''])" @update:value="update(row.key, $event)" />
                <TextInput v-else-if="row.kind === 'TextInput'" :label="row.label ?? row.title" is-label-hidden size="sm"
                  :width="192" :placeholder="row.placeholder" :value="rowValue(row.key)" @update:value="update(row.key, $event)" />
                <Selector v-else-if="row.kind === 'Selector'" :label="row.label ?? row.title" is-label-hidden size="sm"
                  :width="192" :options="row.choices ?? []" :value="rowValue(row.key)" @update:value="update(row.key, $event)" />
                <SegmentedControl v-else-if="row.kind === 'SegmentedControl'" :label="row.label ?? row.title" size="sm"
                  :value="rowValue(row.key)" @update:value="update(row.key, $event)">
                  <SegmentedControlItem v-for="choice in row.choices" :key="choice.value" v-bind="choice" />
                </SegmentedControl>
                <Button v-else-if="row.kind === 'Button'" :label="row.label ?? row.title" size="sm"
                  :variant="row.variant === 'destructive' ? 'destructive' : row.variant === 'primary' ? 'primary' : row.variant === 'ghost' ? 'ghost' : 'secondary'"
                  @click="action(row)" />
              </div>
              <div v-if="row.kind === 'theme'" class="settings-dialog__themes">
                <SelectableCard v-for="theme in themes" :key="theme.value" :label="theme.label" :padding="2"
                  :is-selected="settings.theme === theme.value" @update:is-selected="settings.theme = theme.value">
                  <div class="settings-dialog__samples" inert>
                    <Theme v-for="mode in previewModes(theme.scheme)" :key="mode" :theme="neutralTheme" :mode="mode">
                      <div class="settings-dialog__mini">
                        <div class="settings-dialog__mini-rail" />
                        <div class="settings-dialog__mini-body"><span /><span /><span /></div>
                      </div>
                    </Theme>
                  </div>
                  <Text type="label">{{ theme.label }}</Text>
                </SelectableCard>
              </div>
              <Card v-if="row.key === 'font'" :padding="3" :style="{fontFamily: fontStack}">
                <Text type="body">The quick brown fox jumps over the lazy dog.</Text>
              </Card>
            </template>
          </Card>
          <Card v-if="panelId === 'shortcuts'" variant="muted" :padding="4">
            <Heading :level="3">Shortcuts</Heading>
            <div v-for="shortcut in shortcuts" :key="shortcut.id" class="settings-dialog__row">
              <div class="settings-dialog__name">
                <Icon :icon="settingsOutlineIcons[shortcut.icon] ?? 'info'" size="sm" color="secondary" />
                <Text type="label">{{ shortcut.label }}</Text>
              </div>
              <div class="settings-dialog__shortcut">
                <Button v-if="overrides[shortcut.id]" label="Reset" variant="ghost" size="sm"
                  @click="delete overrides[shortcut.id]" />
                <TextInput v-if="recording === shortcut.id" label="Press keys" is-label-hidden
                  placeholder="Press keys" has-auto-focus :width="96" size="sm" :value="''"
                  :on-key-down="event => capture(event, shortcut.id)" @blur="recording = undefined" />
                <Button v-else :label="`Rebind ${shortcut.label}`" variant="ghost" size="sm"
                  :is-disabled="overrides[shortcut.id] === false" @click="recording = shortcut.id">
                  <Kbd v-if="overrides[shortcut.id] !== false" :keys="chordKeys(overrides[shortcut.id] ?? shortcut.binding)" />
                  <template v-else>No shortcut</template>
                </Button>
                <Switch :label="`${shortcut.label} shortcut`" is-label-hidden
                  :value="overrides[shortcut.id] !== false"
                  @update:value="$event ? delete overrides[shortcut.id] : overrides[shortcut.id] = false" />
              </div>
            </div>
            <Button v-if="Object.keys(overrides).length" label="Reset all to defaults" variant="ghost"
              @click="Object.keys(overrides).forEach(key => delete overrides[key])" />
          </Card>
        </section>
      </div>
    </Dialog>
    <AlertDialog :is-open="deleteOpen" title="Delete your account?"
      description="This demo won't delete anything. In your app, this would permanently delete your account and the workspace with it."
      action-label="Delete account" @open-change="deleteOpen = $event" :on-action="deleteAccount" />
  </div>
</template>

<style scoped>
.settings-dialog-page { min-block-size: 100%; display: grid; place-items: center; }
.settings-dialog { display: grid; grid-template-columns: 260px minmax(0, 1fr); block-size: min(800px, calc(100dvh - 2rem)); }
.settings-dialog__navigation { display: flex; flex-direction: column; gap: var(--spacing-3); padding: var(--spacing-4); overflow: auto; border-inline-end: 1px solid var(--color-border); }
.settings-dialog__heading-row { display: flex; align-items: center; justify-content: space-between; }
.settings-dialog__rail { flex: 1; }
.settings-dialog__tabs { display: none; }
.settings-dialog__pane { padding: var(--spacing-5); display: flex; flex-direction: column; gap: var(--spacing-5); overflow: auto; container: settings-panel / inline-size; }
.settings-dialog__title, .settings-dialog__label { display: flex; align-items: start; flex-direction: column; gap: var(--spacing-1); }
.settings-dialog__name { display: flex; align-items: start; gap: var(--spacing-2); }
.settings-dialog__row { display: flex; justify-content: space-between; align-items: center; gap: var(--spacing-3); padding-block: var(--spacing-3); }
.settings-dialog__themes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--spacing-2); }
.settings-dialog__samples { display: flex; }
.settings-dialog__samples > * { flex: 1; min-inline-size: 0; }
.settings-dialog__mini { display: grid; grid-template-columns: 1fr 2fr; min-block-size: 48px; margin-block-end: var(--spacing-2); overflow: hidden; border-radius: var(--radius-inner); }
.settings-dialog__mini-rail { background: var(--color-background-muted); }
.settings-dialog__mini-body { background: var(--color-background-surface); padding: var(--spacing-2); display: grid; align-content: center; gap: var(--spacing-1); }
.settings-dialog__mini-body span { background: var(--color-border-emphasized); border-radius: var(--radius-inner); inline-size: 66%; block-size: 4px; }
.settings-dialog__shortcut { display: flex; align-items: center; gap: var(--spacing-2); }
@container settings-panel (max-width: 480px) {
  .settings-dialog__row { flex-direction: column; align-items: start; }
}
@media (max-width: 640px) {
  .settings-dialog { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }
  .settings-dialog__navigation { border-inline-end: 0; border-block-end: 1px solid var(--color-border); }
  .settings-dialog__rail, .settings-dialog__pane--search { display: none; }
  .settings-dialog__tabs { display: flex; overflow-x: auto; }
}
</style>
