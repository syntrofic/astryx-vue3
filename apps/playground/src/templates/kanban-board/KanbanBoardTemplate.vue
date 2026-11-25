<script setup lang="ts">
import {computed, onBeforeUnmount, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {InfoTip} from '@syntrofic/core/InfoTip';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {Selector} from '@syntrofic/core/Selector';
import {HStack} from '@syntrofic/core/Stack';
import {StatusDot} from '@syntrofic/core/StatusDot';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {useLongPress} from '@syntrofic/core/hooks';
import type {ColumnId} from './data';
import {COLUMNS, INITIAL_ITEMS} from './data';
import KanbanWorkItem from './KanbanWorkItem.vue';

type Target = {column: ColumnId; index: number};
type Drag = {id: string; x: number; y: number; width: number; height: number; offsetX: number; offsetY: number; target: Target | null};

const items = ref(INITIAL_ITEMS);
const sprint = ref('003');
const sprintOptions = ['003', '002', '001'].map(value => ({value, label: 'Sprint ' + value}));
const drag = ref<Drag | null>(null);
const dragged = computed(() => items.value.find(item => item.id === drag.value?.id));
const lanes = computed(() => COLUMNS.map(meta => ({...meta, items: items.value.filter(item => item.column === meta.id)})));
const board = ref<HTMLElement>();
const showToast = useToast();
let cleanup: (() => void) | undefined;
let lift: (() => void) | undefined;
const longPress = useLongPress({onLongPress: () => lift?.()});

function demo(uniqueID: string, message: string) {
  showToast({body: 'Demo: ' + message, uniqueID});
}

function place(id: string, {column, index}: Target) {
  const item = items.value.find(candidate => candidate.id === id);
  if (!item) return;
  const rest = items.value.filter(candidate => candidate.id !== id);
  const anchor = rest.filter(candidate => candidate.column === column)[index];
  const at = anchor ? rest.indexOf(anchor) : rest.length;
  items.value = [...rest.slice(0, at), {...item, column}, ...rest.slice(at)];
}

function targetAt(x: number, y: number, id: string): Target | null {
  const element = document.elementFromPoint(x, y);
  const lane = element?.closest<HTMLElement>('[data-kanban-lane]');
  if (!lane || !board.value?.contains(lane)) return null;
  const column = lane.dataset.kanbanLane as ColumnId;
  const cards = [...lane.querySelectorAll<HTMLElement>('[data-kanban-item]')].filter(card => card.dataset.kanbanItem !== id);
  const index = cards.findIndex(card => {
    const bounds = card.getBoundingClientRect();
    return y < bounds.top + bounds.height / 2;
  });
  return {column, index: index < 0 ? cards.length : index};
}

function startDrag(event: PointerEvent, id: string) {
  if (event.button !== 0 || !event.isPrimary || cleanup || !(event.currentTarget instanceof HTMLElement) ||
    (event.target instanceof Element && event.target.closest('button, [role="menuitem"], [role="menu"]'))) return;
  const {pointerId, pointerType, clientX, clientY} = event;
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  const base = {id, width: rect.width, height: rect.height, offsetX: clientX - rect.left, offsetY: clientY - rect.top};
  const touch = pointerType === 'touch';
  const previousSelection = document.body.style.userSelect;

  function follow(x: number, y: number) {
    document.body.style.userSelect = 'none';
    drag.value = {...base, x, y, target: targetAt(x, y, id)};
  }
  function move(next: PointerEvent) {
    if (next.pointerId !== pointerId) return;
    if (!drag.value && touch) {
      if (!longPress.moveTo({x: next.clientX, y: next.clientY})) stop();
      return;
    }
    if (!drag.value && Math.abs(next.clientX - clientX) + Math.abs(next.clientY - clientY) < 5) return;
    follow(next.clientX, next.clientY);
  }
  function holdScroll(next: TouchEvent) {
    if (drag.value && next.cancelable) next.preventDefault();
  }
  function finish(next: PointerEvent) {
    if (next.pointerId !== pointerId) return;
    if (drag.value?.target) place(id, drag.value.target);
    stop();
  }
  function cancel(next: PointerEvent) {
    if (next.pointerId === pointerId) stop();
  }
  function escape(next: KeyboardEvent) {
    if (next.key === 'Escape') stop();
  }
  function stop() {
    longPress.cancel();
    drag.value = null;
    lift = undefined;
    cleanup = undefined;
    document.body.style.userSelect = previousSelection;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', escape);
    window.removeEventListener('blur', stop);
    element.removeEventListener('touchmove', holdScroll);
  }
  if (touch) {
    lift = () => follow(clientX, clientY);
    longPress.start({x: clientX, y: clientY});
    element.addEventListener('touchmove', holdScroll, {passive: false});
  }
  cleanup = stop;
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', escape);
  window.addEventListener('blur', stop);
}

const visible = (cards: typeof INITIAL_ITEMS) => cards.filter(item => item.id !== drag.value?.id);
const placeholderAt = (column: ColumnId, index: number) =>
  drag.value?.target?.column === column && drag.value.target.index === index;

onBeforeUnmount(() => cleanup?.());
</script>

<template>
  <Layout height="fill" class="tpl-kanban">
    <template #header>
      <LayoutHeader has-divider :padding="4">
        <Toolbar label="Board actions" :gap="2">
          <template #start>
            <Heading :level="3" :accessibility-level="1">Sprint Board</Heading>
            <Badge :label="items.length" />
          </template>
          <template #end>
            <HStack :gap="2" v-align="center" wrap="wrap">
              <Selector label="Sprint" is-label-hidden :width="200" :value="sprint" :options="sprintOptions"
                @update:value="sprint = $event ?? '003'" />
              <IconButton label="Sort" @click="demo('sort', 'sort options would open here')"><template #icon><Icon icon="arrowsUpDown" size="sm" /></template></IconButton>
              <IconButton label="Filter" @click="demo('filter', 'filters would open here')"><template #icon><Icon icon="funnel" size="sm" /></template></IconButton>
              <IconButton label="Search" @click="demo('search', 'search across the board would open here')"><template #icon><Icon icon="search" size="sm" /></template></IconButton>
              <Button label="Add task" variant="primary" @click="demo('add-task', 'a new task form would open here')" />
            </HStack>
          </template>
        </Toolbar>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent role="main" :padding="0" :is-scrollable="false">
        <div ref="board" class="tpl-kanban-board">
          <Card v-for="lane in lanes" :key="lane.id" variant="muted" :padding="0" class="tpl-kanban-lane">
            <Layout height="fill">
              <template #header>
                <LayoutHeader has-divider :padding="3">
                  <HStack h-align="between" v-align="center">
                    <HStack :gap="2" v-align="center">
                      <StatusDot :variant="lane.variant" :label="lane.title + ' status'" />
                      <Heading :level="4" :accessibility-level="2">{{ lane.title }}</Heading>
                      <InfoTip :content="lane.tooltip" :label="'About ' + lane.title" />
                    </HStack>
                    <Text type="supporting" color="secondary" has-tabular-numbers>{{ lane.items.length }}</Text>
                  </HStack>
                </LayoutHeader>
              </template>
              <template #content>
                <LayoutContent :padding="2" class="tpl-kanban-lane-content" :data-kanban-lane="lane.id">
                  <EmptyState v-if="!visible(lane.items).length && drag?.target?.column !== lane.id" is-compact
                    :title="lane.emptyTitle" :description="lane.emptyDescription">
                    <template #icon><Icon :icon="lane.emptyIcon" size="lg" color="secondary" /></template>
                  </EmptyState>
                  <div class="tpl-kanban-cards">
                    <template v-for="item in lane.items" :key="item.id">
                      <div v-if="item.id !== drag?.id && placeholderAt(lane.id, visible(lane.items).findIndex(card => card.id === item.id))"
                        class="tpl-kanban-placeholder" :style="{height: (drag?.height ?? 0) + 'px'}" />
                      <div :data-kanban-item="item.id" class="tpl-kanban-item"
                        :class="{'tpl-kanban-carried': item.id === drag?.id}" @pointerdown="startDrag($event, item.id)">
                        <KanbanWorkItem :item="item" @move="place(item.id, {column: $event, index: items.length})" />
                      </div>
                    </template>
                    <div v-if="placeholderAt(lane.id, visible(lane.items).length)" class="tpl-kanban-placeholder"
                      :style="{height: (drag?.height ?? 0) + 'px'}" />
                  </div>
                </LayoutContent>
              </template>
            </Layout>
          </Card>
        </div>
      </LayoutContent>
    </template>
  </Layout>
  <Teleport to="body">
    <div v-if="drag && dragged" class="tpl-kanban-floating" aria-hidden="true"
      :style="{width: drag.width + 'px', transform: `translate(${drag.x - drag.offsetX}px, ${drag.y - drag.offsetY}px)`}">
      <KanbanWorkItem :item="dragged" preview />
    </div>
  </Teleport>
</template>

<style scoped>
.tpl-kanban {height: 100dvh;}
.tpl-kanban-board {display: flex; flex-direction: column; gap: var(--spacing-4); height: 100%; overflow: auto; padding: var(--spacing-4);}
.tpl-kanban-lane {flex: none; width: 100%;}
.tpl-kanban-lane-content {min-height: 92px;}
.tpl-kanban-cards {display: grid; gap: var(--spacing-2);}
.tpl-kanban-item {cursor: grab; touch-action: manipulation; user-select: none;}
.tpl-kanban-item:hover {box-shadow: var(--shadow-med);}
.tpl-kanban-carried {position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; opacity: 0; pointer-events: none;}
.tpl-kanban-placeholder {border-radius: var(--radius-container); border: 1px dashed var(--color-border);}
.tpl-kanban-floating {position: fixed; top: 0; left: 0; pointer-events: none; z-index: 1000; box-shadow: var(--shadow-high);}
@media (min-width: 768px) {
  .tpl-kanban-board {flex-direction: row; overflow-y: hidden;}
  .tpl-kanban-lane {width: 300px; height: 100%;}
}
</style>
