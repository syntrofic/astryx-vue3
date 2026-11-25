<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, ref, useId, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {CheckboxList, CheckboxListItem} from '@syntrofic/core/CheckboxList';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Field, inputWrapperStyles} from '@syntrofic/core/Field';
import {List, ListItem} from '@syntrofic/core/List';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {TextInput} from '@syntrofic/core/TextInput';
import {Token} from '@syntrofic/core/Token';
import PrototypeScreen from '../PrototypeScreen.vue';
import PrototypeSheet from '../PrototypeSheet.vue';
import PrototypeTapField from '../PrototypeTapField.vue';
import Note from './PrototypeFieldNote.vue';
import FieldIcon from './PrototypeFieldIcon.vue';

const props = defineProps<{id: string}>();

const countryChoices = ['United States', 'Canada', 'United Kingdom', 'Germany', 'Japan', 'Australia'];
const timezones = Array.from({length: 28}, (_, index) => 'UTC' + (index >= 12 ? '+' : '') + (index - 12) + ':00');
const labels = [
  'Bug', 'Feature', 'Documentation', 'Design', 'Backend', 'Frontend', 'Urgent', 'Blocked',
  'Good first issue', 'Help wanted', 'Duplicate', 'Wontfix', 'Question', 'Enhancement', 'Performance', 'Security',
];
const people = [
  'Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Katherine Johnson', 'Margaret Hamilton',
  'Barbara Liskov', 'Radia Perlman', 'Hedy Lamarr', 'Annie Easley', 'Dorothy Vaughan',
];
const fields = [
  {name: 'status', values: ['Open', 'Closed', 'In review']},
  {name: 'author', values: ['ada', 'grace', 'alan']},
  {name: 'label', values: ['bug', 'feature', 'urgent']},
];
const skills = ['React', 'TypeScript', 'StyleX', 'Node', 'GraphQL', 'Rust', 'Go', 'Python', 'Swift', 'Kotlin', 'Figma', 'Docker'];

const title = computed(() => ({
  selector: 'Selector', multiselector: 'MultiSelector', typeahead: 'Typeahead',
  powersearch: 'PowerSearch', tokenizer: 'Tokenizer',
}[props.id] ?? ''));
const sheet = ref<'country' | 'timezone' | 'labels' | 'people' | 'filters' | 'skills' | null>(null);
const country = ref<string>();
const timezone = ref<string>();
const selected = ref(['Bug', 'Urgent']);
const draft = ref<string[]>([]);
const query = ref('');
const loading = ref(false);
const results = ref<string[]>([]);
const picked = ref<string>();
const search = ref<InstanceType<typeof TextInput> | null>(null);
const filters = ref(['status:Open']);
const activeField = ref<(typeof fields)[number]>();
const tokens = ref(['React', 'TypeScript', 'StyleX']);
const suggestions = computed(() => skills.filter(skill =>
  !tokens.value.includes(skill) && skill.toLowerCase().includes(query.value.toLowerCase()),
));
const fieldId = useId();

const flushList = {marginInline: 'calc(-1 * var(--spacing-3) - 4px)'};
const flushItem = {borderRadius: 'var(--radius-element)', marginInline: '4px'};
const fullWidth = {width: '100%'};

function close() { sheet.value = null; }
function openLabels() {
  draft.value = selected.value.slice();
  sheet.value = 'labels';
}
function applyLabels() {
  selected.value = draft.value.slice();
  close();
}
function chooseCountry(value: string) {
  country.value = value;
  close();
}
function chooseTimezone(value: string) {
  timezone.value = value;
  close();
}
function choosePerson(value: string) {
  picked.value = value;
  close();
}
function addFilter(value: string) {
  if (activeField.value == null) return;
  filters.value = [...new Set([...filters.value, activeField.value.name + ':' + value])];
  activeField.value = undefined;
  close();
}
function addSkill(skill: string) {
  tokens.value = [...tokens.value, skill];
  query.value = '';
}
function filterKeydown(event: KeyboardEvent) {
  if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
  event.preventDefault();
  sheet.value = 'filters';
}

watch(sheet, (open, _, onCleanup) => {
  if (open !== 'people') return;
  const timer = setTimeout(() => search.value?.el?.focus({preventScroll: true}), 60);
  onCleanup(() => clearTimeout(timer));
});

watch([query, sheet], ([text, open], _, onCleanup) => {
  if (open !== 'people') return;
  loading.value = true;
  const timer = setTimeout(() => {
    results.value = people.filter(person => person.toLowerCase().includes(text.toLowerCase()));
    loading.value = false;
  }, 320);
  onCleanup(() => clearTimeout(timer));
});
</script>

<template>
  <PrototypeScreen v-if="title" :title="title">
    <template v-if="id === 'selector'">
      <Note>
        Tapping the field opens a bottom sheet whose height <b>hugs the option list</b>.
        A <b>long</b> list instead opens at a medium detent and can be
        <b>dragged up to full height</b> for easier browsing.
      </Note>
      <PrototypeTapField label="Country" placeholder="Select a country" :value="country" @click="sheet = 'country'" />
      <PrototypeTapField label="Timezone (long list)" placeholder="Select a timezone" :value="timezone" @click="sheet = 'timezone'" />
    </template>
    <template v-else-if="id === 'multiselector'">
      <Note>
        Checkboxes for multi-select, applied on confirm. Because the option list is long and browse-style,
        it's an <b>opt-in detent</b> sheet: it opens at a medium height and you can
        <b>drag the grabber up to go full</b>. Apply stays pinned. (Short multi-selects stay hug/capped.)
      </Note>
      <PrototypeTapField
        label="Labels"
        placeholder="Select labels"
        :value="selected.length ? selected.join(', ') : undefined"
        @click="openLabels" />
    </template>
    <template v-else-if="id === 'typeahead'">
      <Note>
        Opens a <b>pinned-tall</b> sheet. Results stream in async; the fixed height
        means the sheet doesn't resize on every keystroke.
      </Note>
      <PrototypeTapField
        label="Assignee"
        placeholder="Search people"
        :value="picked"
        :chevron="false"
        @click="sheet = 'people'">
        <template #icon><FieldIcon kind="search" /></template>
      </PrototypeTapField>
    </template>
    <template v-else-if="id === 'powersearch'">
      <Note>
        Structured filter builder opens a <b>pinned-tall</b> sheet — results are unstable
        while composing tokens, so the height stays fixed.
      </Note>
      <Field label="Filters" is-label-hidden :input-i-d="fieldId" width="100%">
        <div
          :id="fieldId"
          :class="inputWrapperStyles.base"
          class="filter-box"
          tabindex="0"
          @click="sheet = 'filters'"
          @keydown="filterKeydown">
          <FieldIcon kind="search" color="secondary" />
          <Token
            v-for="token in filters"
            :key="token"
            :label="token"
            size="sm"
            :xstyle="{flexShrink: 0}"
            @remove="filters = filters.filter(value => value !== token)" />
          <span>Add filter…</span>
        </div>
      </Field>
    </template>
    <template v-else>
      <Note>
        Existing tokens sit in a <b>horizontally scrolling row</b> (no wrap reflow).
        Adding tokens opens a <b>pinned-tall</b>, search-driven sheet.
      </Note>
      <Field label="Skills" :input-i-d="fieldId" width="100%">
        <div :id="fieldId" :class="inputWrapperStyles.base" class="token-row">
          <Token
            v-for="token in tokens"
            :key="token"
            :label="token"
            size="sm"
            :xstyle="{flexShrink: 0}"
            @remove="tokens = tokens.filter(value => value !== token)" />
          <Button label="Add" variant="ghost" size="sm" :xstyle="{flexShrink: 0}" @click="sheet = 'skills'">
            <template #icon><FieldIcon kind="plus" :size="14" /></template>
          </Button>
        </div>
      </Field>
    </template>
  </PrototypeScreen>

  <template v-if="id === 'selector'">
    <PrototypeSheet :open="sheet === 'country'" height="hug" title="Country" @close="close">
      <List has-dividers density="spacious" :xstyle="flushList">
        <ListItem v-for="value in countryChoices" :key="value" :label="value" :is-selected="value === country"
          :xstyle="flushItem" @click="chooseCountry(value)">
          <template v-if="value === country" #end><FieldIcon kind="check" :size="20" color="accent" /></template>
        </ListItem>
      </List>
    </PrototypeSheet>
    <PrototypeSheet :open="sheet === 'timezone'" :snap-points="[0.5, 0.92]" title="Timezone" @close="close">
      <List has-dividers density="spacious" :xstyle="flushList">
        <ListItem v-for="value in timezones" :key="value" :label="value" :is-selected="value === timezone"
          :xstyle="flushItem" @click="chooseTimezone(value)">
          <template v-if="value === timezone" #end><FieldIcon kind="check" :size="20" color="accent" /></template>
        </ListItem>
      </List>
    </PrototypeSheet>
  </template>

  <PrototypeSheet v-else-if="id === 'multiselector'" :open="sheet === 'labels'" :snap-points="[0.5, 0.92]" title="Labels" @close="close">
    <CheckboxList label="Labels" is-label-hidden v-model:value="draft" has-dividers
      :container-xstyle="{marginInline: 'calc(-1 * var(--spacing-3))'}">
      <CheckboxListItem v-for="label in labels" :key="label" :label="label" :value="label" :xstyle="flushItem" />
    </CheckboxList>
    <template #footer>
      <Button :label="draft.length ? 'Apply (' + draft.length + ')' : 'Apply'" variant="primary" :xstyle="fullWidth" @click="applyLabels" />
    </template>
  </PrototypeSheet>

  <PrototypeSheet v-else-if="id === 'typeahead'" :open="sheet === 'people'" height="tall" title="Assign to" @close="close">
    <div class="sticky-search people-search">
      <TextInput ref="search" label="Search" is-label-hidden placeholder="Search people" start-icon="search" v-model:value="query" />
    </div>
    <div v-if="loading" class="loading-options">
      <Skeleton v-for="index in 6" :key="index" :index="index - 1" :height="16" :width="(80 - (index - 1) * 6) + '%'" />
    </div>
    <List v-else-if="results.length" has-dividers density="spacious">
      <ListItem v-for="person in results" :key="person" :label="person" :is-selected="person === picked" @click="choosePerson(person)">
        <template v-if="person === picked" #end><FieldIcon kind="check" :size="20" color="accent" /></template>
      </ListItem>
    </List>
    <EmptyState v-else title="No matches" :description="'No people match “' + query + '”.'" is-compact>
      <template #icon><FieldIcon kind="search" :size="24" /></template>
    </EmptyState>
  </PrototypeSheet>

  <PrototypeSheet v-else-if="id === 'powersearch'" :open="sheet === 'filters'" height="tall" title="Add filter" @close="close">
    <List v-if="!activeField" has-dividers density="spacious">
      <ListItem v-for="field in fields" :key="field.name" :label="field.name" description="Choose a value" @click="activeField = field">
        <template #end><FieldIcon kind="chevron-right" color="secondary" /></template>
      </ListItem>
    </List>
    <template v-else>
      <div class="filter-back">
        <Button :label="activeField.name" variant="ghost" size="sm" @click="activeField = undefined">
          <template #icon><FieldIcon kind="back" /></template>
        </Button>
      </div>
      <List has-dividers density="spacious">
        <ListItem v-for="value in activeField.values" :key="value" :label="value" @click="addFilter(value)" />
      </List>
    </template>
  </PrototypeSheet>

  <PrototypeSheet v-else-if="id === 'tokenizer'" :open="sheet === 'skills'" height="tall" title="Add skills" @close="close">
    <div class="sticky-search">
      <TextInput label="Search" is-label-hidden placeholder="Search skills" start-icon="search" v-model:value="query" />
    </div>
    <List has-dividers density="spacious">
      <ListItem v-for="skill in suggestions" :key="skill" :label="skill" @click="addSkill(skill)">
        <template #start><FieldIcon kind="plus" color="accent" /></template>
      </ListItem>
    </List>
  </PrototypeSheet>
</template>

<style scoped>
.filter-box {
  flex-wrap: wrap;
  min-height: 44px;
  gap: 6px;
  cursor: pointer;
}
.filter-box > span { color: var(--color-text-secondary); font-size: 14px; }
.token-row { gap: 8px; overflow-x: auto; }
.sticky-search {
  position: sticky;
  top: 0;
  background: var(--color-background-surface);
  padding-block: 4px 8px;
}
.people-search { z-index: 1; }
.loading-options { display: flex; flex-direction: column; gap: 12px; padding-top: 8px; }
.filter-back { align-self: flex-start; padding-bottom: 4px; }
</style>
