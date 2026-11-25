<script setup lang="ts">
import {computed, useId} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {Text} from '@syntrofic/core/Text';
import {
  ALL_COLUMN_KEYS,
  COLUMN_LABELS,
  INITIAL_VIEW,
  type ViewState,
} from './jobData';
import {AddIcon, CloseIcon, DragIcon} from './jobIcons';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {useJobColumnReorder} from './useJobColumnReorder';
import {densities, edges, groupings} from './jobViewOptions';

const props = defineProps<{
  view: ViewState;
  section: 'columns' | 'density' | 'sticky' | 'grouping';
  compact: boolean;
}>();
const emit = defineEmits<{change: [view: ViewState]}>();
const id = useId();
const available = computed(() =>
  ALL_COLUMN_KEYS.filter((key) => !props.view.columnKeys.includes(key)),
);
const disabledMessage =
  'Freezing is off on a narrow screen: a pinned column would leave too little width to scroll the rest.';
function update<K extends keyof ViewState>(key: K, value: ViewState[K]) {
  emit('change', {...props.view, [key]: value});
}
const {
  session,
  drop,
  setRow,
  click,
  keyDown,
  pointerDown,
  pointerMove,
  pointerEnd,
} = useJobColumnReorder(
  () => props.view.columnKeys,
  (next) => update('columnKeys', next),
);
</script>

<template>
  <div v-if="section === 'columns'" class="job-view-transfer">
    <VisuallyHidden :id="`${id}-reorder-hint`">
      Press Space or Enter to pick up a column. Use the arrow keys to move it,
      Space or Enter to drop, or Escape to cancel.
    </VisuallyHidden>
    <section role="group" :aria-labelledby="`${id}-displayed`">
      <div class="job-view-transfer-heading">
        <Text :id="`${id}-displayed`" type="label" color="secondary"
          >Displayed columns</Text
        >
        <Button
          label="Restore"
          size="sm"
          variant="ghost"
          @click="update('columnKeys', [...INITIAL_VIEW.columnKeys])"
        />
      </div>
      <div class="job-view-transfer-list">
        <List density="compact" aria-label="Displayed columns">
          <ListItem
            v-for="key in view.columnKeys"
            :key="key"
            :ref="(instance) => setRow(key, instance)"
            :label="COLUMN_LABELS[key]"
            class="job-reorder-row"
            :class="{
              'job-reorder-row--picked':
                session?.key === key && session.mode === 'keyboard',
              'job-reorder-row--dragging':
                session?.key === key &&
                session.mode === 'pointer' &&
                session.moved,
              'job-reorder-drop-before':
                drop?.key === key && drop.side === 'before',
              'job-reorder-drop-after':
                drop?.key === key && drop.side === 'after',
            }"
          >
            <template #start>
              <Button
                :label="`Reorder ${COLUMN_LABELS[key]}`"
                :aria-describedby="`${id}-reorder-hint`"
                :aria-pressed="
                  session?.key === key && session.mode === 'keyboard'
                "
                :class="{'job-reorder-grip--active': session?.key === key}"
                class="job-reorder-grip"
                data-job-column-grip=""
                size="sm"
                variant="ghost"
                is-icon-only
                @click="click(key)"
                @keydown="keyDown($event, key)"
                @pointerdown="pointerDown($event, key)"
                @pointermove="pointerMove"
                @pointerup="pointerEnd($event, false)"
                @pointercancel="pointerEnd($event, true)"
                @lostpointercapture="pointerEnd($event, true)"
              >
                <template #icon><Icon :icon="DragIcon" size="sm" /></template>
              </Button>
            </template>
            <template #end>
              <Button
                :label="'Remove ' + COLUMN_LABELS[key]"
                size="sm"
                variant="ghost"
                is-icon-only
                :is-disabled="key === 'summary'"
                :tooltip="
                  key === 'summary'
                    ? 'Job names every row, so it cannot be removed.'
                    : undefined
                "
                @click="
                  update(
                    'columnKeys',
                    view.columnKeys.filter((column) => column !== key),
                  )
                "
              >
                <template #icon><Icon :icon="CloseIcon" size="sm" /></template>
              </Button>
            </template>
          </ListItem>
        </List>
      </div>
    </section>
    <section role="group" :aria-labelledby="`${id}-available`">
      <div class="job-view-transfer-heading">
        <Text :id="`${id}-available`" type="label" color="secondary"
          >Available columns</Text
        >
        <Button
          label="Select all"
          size="sm"
          variant="ghost"
          :is-disabled="!available.length"
          @click="update('columnKeys', [...view.columnKeys, ...available])"
        />
      </div>
      <div class="job-view-transfer-list">
        <List
          v-if="available.length"
          density="compact"
          aria-label="Available columns"
        >
          <ListItem
            v-for="key in available"
            :key="key"
            :label="COLUMN_LABELS[key]"
          >
            <template #end>
              <Button
                :label="'Add ' + COLUMN_LABELS[key]"
                size="sm"
                variant="ghost"
                is-icon-only
                @click="update('columnKeys', [...view.columnKeys, key])"
              >
                <template #icon><Icon :icon="AddIcon" size="sm" /></template>
              </Button>
            </template>
          </ListItem>
        </List>
        <Text v-else type="supporting" color="secondary" class="job-view-empty"
          >All columns are displayed.</Text
        >
      </div>
    </section>
  </div>
  <div v-else class="job-view-options">
    <RadioList
      v-if="section === 'density'"
      label="Density"
      is-label-hidden
      :value="view.density"
      @change="(value) => update('density', value as ViewState['density'])"
    >
      <RadioListItem
        v-for="option in densities"
        :key="option.value"
        v-bind="option"
      />
    </RadioList>
    <template v-else-if="section === 'sticky'">
      <RadioList
        v-for="edge in edges"
        :key="edge.key"
        :label="edge.label"
        :value="compact ? 'none' : view[edge.key]"
        :is-disabled="compact"
        :disabled-message="disabledMessage"
        @change="
          (value) => update(edge.key, value as ViewState[typeof edge.key])
        "
      >
        <RadioListItem
          v-for="option in edge.options"
          :key="option.value"
          v-bind="option"
        />
      </RadioList>
    </template>
    <RadioList
      v-else
      label="Grouping"
      is-label-hidden
      :value="view.grouping"
      @change="(value) => update('grouping', value as ViewState['grouping'])"
    >
      <RadioListItem
        v-for="option in groupings"
        :key="option.value"
        v-bind="option"
      />
    </RadioList>
  </div>
</template>

<style scoped>
.job-view-transfer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  border-block-start: var(--border-width) solid var(--color-border);
}
.job-view-transfer > section + section {
  border-inline-start: var(--border-width) solid var(--color-border);
}
.job-view-transfer-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-1);
  padding: var(--spacing-2);
}
.job-view-transfer-list {
  padding: 0 var(--spacing-2) var(--spacing-3);
  max-block-size: min(42vh, 360px);
  overflow: auto;
}
.job-view-empty {
  display: block;
  padding: var(--spacing-3) var(--spacing-2);
}
.job-view-options {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  padding: 0 var(--spacing-4) var(--spacing-4);
}
.job-reorder-row {
  transition:
    opacity var(--duration-fast),
    background-color var(--duration-fast);
}
.job-reorder-row--picked {
  background-color: var(--color-accent-muted);
}
.job-reorder-row--dragging {
  opacity: 0.5;
  user-select: none;
}
.job-reorder-grip {
  cursor: grab;
  touch-action: none;
  margin-inline-start: calc(-1 * var(--spacing-1-5));
}
.job-reorder-grip--active {
  cursor: grabbing;
}
.job-reorder-drop-before,
.job-reorder-drop-after {
  position: relative;
}
.job-reorder-drop-before::before,
.job-reorder-drop-after::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  block-size: 2px;
  background-color: var(--color-accent);
  border-radius: var(--radius-full);
  pointer-events: none;
}
.job-reorder-drop-before::before {
  inset-block-start: calc(-1 * var(--spacing-0-5));
}
.job-reorder-drop-after::after {
  inset-block-end: calc(-1 * var(--spacing-0-5));
}
@media (prefers-reduced-motion: reduce) {
  .job-reorder-row {
    transition-duration: 0s;
  }
}
</style>
