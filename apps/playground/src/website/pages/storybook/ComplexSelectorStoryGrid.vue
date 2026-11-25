<script setup lang="ts">
import {onBeforeUnmount, watch} from 'vue';
import {useGridFocus} from '@syntrofic/core/composables';
import {fruits, ripenessLevels, type FruitValue} from './complexSelectorStoryData';

const props = defineProps<{value: FruitValue}>();
const emit = defineEmits<{select: [value: FruitValue]}>();
const {gridRef, handleKeyDown, handleFocus, focusCell} = useGridFocus<HTMLDivElement>({
  columns: ripenessLevels.length,
  cellSelector: '[role="gridcell"]',
  hasRovingTabIndex: true,
});

let frame: number | undefined;
watch([gridRef, () => props.value], ([grid, value]) => {
  if (!grid) return;
  if (frame !== undefined) cancelAnimationFrame(frame);
  const row = fruits.findIndex(fruit => fruit.id === value.fruit);
  const column = ripenessLevels.findIndex(level => level.id === value.ripeness);
  frame = requestAnimationFrame(() => focusCell(row >= 0 && column >= 0 ? row * ripenessLevels.length + column : 0));
}, {flush: 'post'});
onBeforeUnmount(() => {
  if (frame !== undefined) cancelAnimationFrame(frame);
});
function isSelected(fruit: FruitValue['fruit'], ripeness: FruitValue['ripeness']) {
  return props.value.fruit === fruit && props.value.ripeness === ripeness;
}
</script>

<template>
  <div ref="gridRef" class="fruit-grid" role="grid" aria-label="Fruit ripeness choices"
    @keydown="handleKeyDown" @focusin="handleFocus">
    <div v-for="fruit in fruits" :key="fruit.id" class="fruit-row" role="row">
      <div class="fruit-summary" role="rowheader">
        <span class="fruit-emoji" aria-hidden="true">{{ fruit.emoji }}</span>
        <span class="fruit-text">
          <span class="fruit-name">{{ fruit.id }}</span>
          <span class="fruit-description">{{ fruit.description }}</span>
        </span>
      </div>
      <button v-for="level in ripenessLevels" :key="level.id" class="fruit-level"
        type="button" role="gridcell" :aria-label="`${fruit.id}, ${level.id}: ${level.description}`"
        :aria-selected="isSelected(fruit.id, level.id) || undefined" :tabindex="isSelected(fruit.id, level.id) ? 0 : -1"
        @click="emit('select', {fruit: fruit.id, ripeness: level.id})">
        {{ level.shortLabel }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.fruit-grid,
.fruit-text {
  display: flex;
  flex-direction: column;
}

.fruit-grid {
  gap: var(--spacing-1);
}

.fruit-row {
  display: grid;
  grid-template-columns: minmax(156px, 1fr) repeat(4, 56px);
  align-items: center;
  column-gap: var(--spacing-1);
  min-height: 48px;
  padding-block: var(--spacing-1);
  padding-inline: var(--spacing-2);
  border-radius: var(--radius-container);
  background-color: transparent;
}

.fruit-row:focus-within {
  background-color: var(--color-background-muted);
}

.fruit-summary {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

.fruit-summary,
.fruit-text {
  min-width: 0;
}

.fruit-emoji {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  background-color: var(--color-background-muted);
  font-size: 17px;
  flex-shrink: 0;
}

.fruit-name,
.fruit-description {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fruit-name {
  color: var(--color-text-primary);
  font-size: var(--text-label-size);
  font-weight: var(--font-weight-semibold);
}

.fruit-description,
.fruit-level {
  color: var(--color-text-secondary);
  font-size: var(--text-supporting-size);
}

.fruit-level {
  border: var(--border-width) solid var(--color-border);
  border-radius: var(--radius-full);
  background-color: var(--color-background-card);
  min-height: 30px;
  padding-inline: var(--spacing-2);
  font-family: inherit;
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  opacity: 0.68;
  transition-property: opacity, background-color, border-color, color, box-shadow;
  transition-duration: var(--duration-fast);
  transition-timing-function: var(--ease-standard);
  outline: none;
  outline-offset: 2px;
}

.fruit-level:focus-visible {
  outline: 2px solid var(--color-accent);
}

@media (hover: hover) {
  .fruit-row:hover {
    background-color: var(--color-background-muted);
  }

  .fruit-level:hover {
    opacity: 1;
    border-color: var(--color-border-emphasized);
    color: var(--color-text-primary);
  }
}

.fruit-level[aria-selected="true"] {
  opacity: 1;
  border-color: var(--color-accent);
  background-color: var(--color-accent);
  color: var(--color-on-accent);
  box-shadow: var(--shadow-low);
}
</style>
