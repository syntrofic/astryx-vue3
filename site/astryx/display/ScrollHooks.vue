<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, nextTick, ref, watch } from 'vue'
import {
  SButton, SCard, SChip, SDropdown, SHeading, SLink, SStack, SSwitch, SText,
  useFocusTrap, useOverflow, useScrollableArea, useScrollLock, useScrollOverflow, useToast,
} from '../../../src'

defineProps<{ example: string }>()
const actions = ['Bold', 'Italic', 'Underline', 'Strikethrough', 'Link', 'Quote', 'Code', 'Clear formatting']
const { containerRef, measureRef, visibleCount, hasOverflow } = useOverflow(actions.length, { gap: 4 })
const menuItems = computed(() => actions.slice(visibleCount.value).map(label => ({ id: label, label })))
const toast = useToast()
function apply(label: string) { toast({ body: 'Demo: ' + label + ' would apply here' }) }

const menuOpen = ref(false)
const menu = ['Products', 'Pricing', 'Customers', 'Support']
useScrollLock(menuOpen)
const { containerRef: dialog, focusFirst } = useFocusTrap({ isActive: menuOpen, onEscape: closeMenu })
async function openMenu() {
  menuOpen.value = true
  dialog.value?.showModal()
  await nextTick()
  focusFirst()
}
function closeMenu() {
  dialog.value?.close()
  menuOpen.value = false
}

const filterOptions = ['Open now', 'Free delivery', 'Vegetarian', 'Under $15', 'Top rated', 'Outdoor seating', 'Pet friendly']
const filters = ref(filterOptions.slice(0, 2))
const rtl = ref(false)
const { scrollRef, overflowStart, overflowEnd, measure } = useScrollOverflow()
watch(rtl, measure, { flush: 'post' })
const nextFilter = computed(() => filterOptions.find(label => !filters.value.includes(label)))
const masks = computed(() => ({
  left: rtl.value ? overflowEnd.value : overflowStart.value,
  right: rtl.value ? overflowStart.value : overflowEnd.value,
}))
const activity = [
  'Maya created the Checkout project', 'Sam invited Lee', 'Build 318 passed', 'Lee opened "Card total rounds down"',
  'Maya deployed 1.4.2 to staging', 'Build 319 failed', 'Sam fixed the rounding test', 'Build 320 passed',
  'Maya deployed 1.4.3 to production', 'Lee closed "Card total rounds down"',
]
const count = ref(3)
const { viewport, content, state, viewportAttrs } = useScrollableArea({ axis: 'block', keyboardOwner: 'viewport', overscroll: 'contain' })
const shadow = computed(() => [
  state.value.blockStart && 'inset 0 12px 8px -8px var(--sy-astryx-color-shadow)',
  state.value.blockEnd && 'inset 0 -12px 8px -8px var(--sy-astryx-color-shadow)',
].filter(Boolean).join(', '))
</script>

<template>
  <SCard v-if="example === 'useOverflowHookUsage'" class="overflow-hook" :padding="8">
    <div :ref="measureRef" class="overflow-hook__row overflow-hook__measure" aria-hidden="true" inert>
      <SButton v-for="label in actions" :key="label" :label="label" variant="ghost" size="sm" />
      <div data-overflow-indicator><SButton label="More" variant="ghost" size="sm" icon="chevronDown" /></div>
    </div>
    <div :ref="containerRef" class="overflow-hook__row" role="group" aria-label="Text formatting">
      <SButton v-for="label in actions.slice(0, visibleCount)" :key="label" :label="label" variant="ghost" size="sm" @click="apply(label)" />
      <SDropdown v-if="hasOverflow" label="More" :items="menuItems" @action="apply">
        <template #trigger><SButton label="More" variant="ghost" size="sm" icon="chevronDown" /></template>
      </SDropdown>
    </div>
  </SCard>
  <template v-else-if="example === 'useScrollLockHookUsage'">
    <SButton label="Menu" @click="openMenu" />
    <dialog ref="dialog" class="scroll-lock-menu" aria-label="Menu" @cancel.prevent="closeMenu" @close="menuOpen = false">
      <nav aria-label="Site menu">
        <SStack direction="vertical" :gap="16" align="start">
          <SButton label="Close menu" variant="secondary" @click="closeMenu" />
          <SLink v-for="label in menu" :key="label" :href="'#menu-' + label.toLowerCase()" @click="closeMenu">{{ label }}</SLink>
        </SStack>
      </nav>
    </dialog>
  </template>
  <SStack v-else-if="example === 'useScrollOverflowHookUsage'" direction="vertical" :width="320" max-width="100%" :gap="12">
    <div :dir="rtl ? 'rtl' : 'ltr'">
      <div :ref="scrollRef" class="filter-strip" role="group" aria-label="Active filters" :data-fade-left="masks.left" :data-fade-right="masks.right">
        <SChip v-for="label in filters" :key="label" :label="label" removable @remove="filters = filters.filter(filter => filter !== label)" />
      </div>
    </div>
    <SStack direction="horizontal" :gap="12" align="center" wrap>
      <SButton variant="secondary" label="Add filter" :disabled="!nextFilter" @click="nextFilter && filters.push(nextFilter)" />
      <SSwitch v-model="rtl" label="Right to left" />
    </SStack>
  </SStack>
  <SCard v-else :width="320" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SStack direction="horizontal" justify="between" align="center" :gap="8">
        <SHeading :level="4">Activity log</SHeading>
        <SButton variant="secondary" label="Add entry" :disabled="count === activity.length" @click="count++" />
      </SStack>
      <div ref="viewport" v-bind="viewportAttrs" role="region" aria-label="Activity log" class="sy-scrollable-area"
        :style="{ height: '160px', boxShadow: shadow }">
        <div ref="content" class="sy-scrollable-area__content">
          <SStack direction="vertical" :gap="8">
            <SText v-for="entry in activity.slice(0, count)" :key="entry" type="body">{{ entry }}</SText>
          </SStack>
        </div>
      </div>
    </SStack>
  </SCard>
</template>

<style scoped>
.overflow-hook { position: relative; width: 480px; min-width: 120px; max-width: 100%; resize: horizontal; overflow: hidden; }
.overflow-hook__row { display: flex; gap: 4px; }
.overflow-hook__row > * { flex-shrink: 0; }
.overflow-hook__measure { position: absolute; visibility: hidden; height: 0; overflow: hidden; white-space: nowrap; pointer-events: none; }
.filter-strip { display: flex; gap: 8px; overflow: auto hidden; }
.filter-strip > * { flex-shrink: 0; }
.filter-strip[data-fade-left='true'] { mask-image: linear-gradient(to right, transparent, black 32px); }
.filter-strip[data-fade-right='true'] { mask-image: linear-gradient(to left, transparent, black 32px); }
.filter-strip[data-fade-right='true'][data-fade-left='true'] { mask-image: linear-gradient(to right, transparent, black 32px, black calc(100% - 32px), transparent); }
.scroll-lock-menu {
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  border: 0;
  overflow-y: auto;
  padding: 16px;
  color: var(--sy-text);
  background: var(--sy-astryx-color-background-surface);
}
</style>
