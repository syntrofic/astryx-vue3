<script setup lang="ts">
import {
  DropdownMenuCheckboxItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger,
} from 'reka-ui'
import SMenuItem from '../components/SMenuItem.vue'
import SMenuSection from '../components/SMenuSection.vue'
import type { MenuEntry } from '../types'

const props = defineProps<{
  items: readonly MenuEntry[]
  selected: readonly string[]
  context?: boolean
  target?: string | HTMLElement
  theme?: string
}>()
const emit = defineEmits<{ action: [id: string]; change: [value: string[]] }>()

function change(id: string, checked: boolean) {
  const next = new Set(props.selected)
  if (checked) next.add(id)
  else next.delete(id)
  emit('change', [...next])
}

function selectRadio(items: readonly { id: string }[], id: unknown) {
  if (typeof id !== 'string') return
  const group = new Set(items.map(item => item.id))
  emit('change', [...props.selected.filter(value => !group.has(value)), id])
}
</script>

<template>
  <template v-for="entry in items" :key="entry.id">
    <DropdownMenuSeparator v-if="entry.kind === 'separator'" class="sy-menu__separator" />
    <SMenuSection v-else-if="entry.kind === 'section'" :label="entry.label">
      <SMenuItems :items="entry.items" :selected="selected" :context="context" :target="target" :theme="theme" @action="emit('action', $event)" @change="emit('change', $event)" />
    </SMenuSection>
    <DropdownMenuSub v-else-if="entry.kind === 'submenu'">
      <DropdownMenuSubTrigger class="sy-menu__item" :disabled="entry.disabled" :text-value="entry.label">
        {{ entry.label }}<span class="sy-menu__submenu-arrow" aria-hidden="true"></span>
      </DropdownMenuSubTrigger>
      <Teleport :to="target ?? 'body'" :disabled="!context">
        <DropdownMenuSubContent class="sy-floating-panel sy-menu" :class="{ 'sy-context-menu__panel': context }"
          :data-sy-theme="theme" :side-offset="5" :collision-padding="12" loop>
          <SMenuItems :items="entry.items" :selected="selected" :context="context" :target="target" :theme="theme" @action="emit('action', $event)" @change="emit('change', $event)" />
        </DropdownMenuSubContent>
      </Teleport>
    </DropdownMenuSub>
    <SMenuSection v-else-if="entry.kind === 'radio-group'" :label="entry.label">
      <DropdownMenuRadioGroup
        :model-value="entry.items.find(item => selected.includes(item.id))?.id"
        @update:model-value="selectRadio(entry.items, $event)"
      >
        <DropdownMenuRadioItem
          v-for="item in entry.items"
          :key="item.id"
          :value="item.id"
          :disabled="item.disabled"
          :text-value="item.label"
          class="sy-menu__item"
          @select.prevent
        >{{ item.label }}<span class="sy-menu__indicator" aria-hidden="true"></span></DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </SMenuSection>
    <DropdownMenuCheckboxItem
      v-else-if="entry.kind === 'checkbox'"
      class="sy-menu__item"
      :text-value="entry.label"
      :disabled="entry.disabled"
      :model-value="selected.includes(entry.id)"
      @update:model-value="change(entry.id, $event)"
      @select.prevent
    >{{ entry.label }}<span class="sy-menu__indicator" aria-hidden="true"></span></DropdownMenuCheckboxItem>
    <SMenuItem
      v-else
      :text-value="entry.label"
      :disabled="entry.disabled"
      :tone="entry.tone"
      @select="emit('action', entry.id)"
    >{{ entry.label }}</SMenuItem>
  </template>
</template>
