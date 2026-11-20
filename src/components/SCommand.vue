<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { searchCommands, type CommandGroup, type CommandItem } from '../internal/command'
import { matchesShortcut } from '../internal/keyboard-shortcut'
import { useShellMeasurement } from '../internal/shell-layout'
import SButton from './SButton.vue'
import SDialog from './SDialog.vue'
import SKbd from './SKbd.vue'
import SMotionText from './SMotionText.vue'

const props = withDefaults(defineProps<{
  title: string
  groups: readonly CommandGroup[]
  inputLabel?: string
  placeholder?: string
  emptyText?: string
  clearLabel?: string
  backLabel?: string
  dismissLabel?: string
  listLabel?: string
  defaultOpen?: boolean
  defaultQuery?: string
  size?: 'sm' | 'md' | 'lg'
  backdrop?: 'opaque' | 'transparent' | 'blur'
  shortcut?: string | false
  autoFocus?: boolean
  closeOnBackdrop?: boolean
  closeOnSelect?: boolean
  resetOnClose?: boolean
  showSeparators?: boolean
  filter?: (item: CommandItem, query: string) => boolean
}>(), {
  inputLabel: 'Search commands', placeholder: 'Search commands…', emptyText: 'No commands found.',
  clearLabel: 'Clear', backLabel: 'Back', dismissLabel: 'Close', listLabel: 'Commands', defaultQuery: '',
  size: 'md', backdrop: 'opaque', shortcut: 'mod+k', autoFocus: true, closeOnBackdrop: true,
  closeOnSelect: true, resetOnClose: true,
})

const openModel = defineModel<boolean | undefined>('open', { default: undefined })
const queryModel = defineModel<string>('query')
const open = computed({
  get: () => openModel.value ?? props.defaultOpen ?? false,
  set: value => { openModel.value = value },
})
const query = computed({
  get: () => queryModel.value ?? props.defaultQuery,
  set: value => { queryModel.value = value },
})
const emit = defineEmits<{ select: [item: CommandItem]; pageChange: [item: CommandItem | null] }>()
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const rail = ref<HTMLElement | null>(null)
const height = useShellMeasurement(rail, element => element.offsetHeight)
const listId = `sy-command-${useId()}`
const history = ref<{ group: string; item: string; query: string }[]>([])
const active = ref<string>()
const page = computed(() => {
  let groups = props.groups
  let item: CommandItem | null = null
  for (const entry of history.value) {
    const next = groups.find(group => group.id === entry.group)?.items.find(option => option.id === entry.item)
    if (!next?.children?.length) break
    item = next
    groups = next.children
  }
  return { groups, item }
})
const groups = computed(() => searchCommands(page.value.groups, query.value, props.filter).map(group => ({
  ...group,
  items: group.items.map(item => ({ item, nodeId: `${listId}-${encodeURIComponent(group.id)}:${encodeURIComponent(item.id)}`, group: group.id })),
})))
const enabled = computed(() => groups.value.flatMap(group => group.items).filter(entry => !entry.item.disabled))
const selected = computed(() => enabled.value.find(entry => entry.nodeId === active.value) ?? enabled.value[0])
let owner: Document | undefined

function activate(entry: (typeof enabled.value)[number]) {
  if (entry.item.disabled) return
  if (entry.item.children?.length) {
    history.value = [...history.value, { group: entry.group, item: entry.item.id, query: query.value }]
    query.value = ''
    active.value = undefined
    emit('pageChange', entry.item)
    input.value?.focus({ preventScroll: true })
    return
  }
  if (props.closeOnSelect) open.value = false
  emit('select', entry.item)
}

function back() {
  const previous = history.value.at(-1)
  if (!previous) return
  history.value = history.value.slice(0, -1)
  query.value = previous.query
  active.value = groups.value.flatMap(group => group.items)
    .find(entry => entry.group === previous.group && entry.item.id === previous.item)?.nodeId
  emit('pageChange', page.value.item)
  input.value?.focus({ preventScroll: true })
}

function clear() {
  query.value = ''
  input.value?.focus({ preventScroll: true })
}

function keyboard(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return
  if (event.key === 'Backspace' && !query.value && history.value.length) {
    event.preventDefault()
    back()
    return
  }
  if (event.key === 'Enter' && selected.value) {
    event.preventDefault()
    activate(selected.value)
    return
  }
  const { key, ctrlKey, metaKey } = event
  const end = (ctrlKey || metaKey) && (key === 'Home' || key === 'End')
  if (!enabled.value.length || (!end && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(key))) return
  event.preventDefault()
  const current = enabled.value.indexOf(selected.value)
  const max = enabled.value.length - 1
  let index = current
  switch (key) {
    case 'Home': index = 0; break
    case 'End': index = max; break
    case 'ArrowUp': index = current <= 0 ? max : current - 1; break
    case 'ArrowDown': index = current >= max ? 0 : current + 1; break
    case 'PageUp': index = Math.max(0, current - 5); break
    case 'PageDown': index = Math.min(max, current + 5); break
  }
  active.value = enabled.value[index]?.nodeId
  void nextTick(() => owner?.getElementById(active.value ?? '')?.scrollIntoView({ block: 'nearest' }))
}

function escape(event: KeyboardEvent) {
  if (event.isComposing || !history.value.length) return
  event.preventDefault()
  event.stopPropagation()
  back()
}

function measure() {
  const surface = rail.value
  const option = owner?.getElementById(selected.value?.nodeId ?? '')
  if (!surface || !option || !surface.contains(option) || !option.offsetHeight) {
    surface?.removeAttribute('data-active')
    return
  }
  surface.style.setProperty('--sy-command-highlight-y', `${option.offsetTop}px`)
  surface.style.setProperty('--sy-command-highlight-height', `${option.offsetHeight}px`)
  surface.setAttribute('data-active', '')
}

function hotkey(event: KeyboardEvent) {
  if (!owner || !matchesShortcut(event, props.shortcut, owner)) return
  const anotherModal = owner.querySelector(':modal')
  if (anotherModal && !anotherModal.contains(input.value)) return
  event.preventDefault()
  open.value = !open.value
}

onMounted(() => {
  owner = root.value?.ownerDocument
  owner?.addEventListener('keydown', hotkey)
  measure()
})
onBeforeUnmount(() => owner?.removeEventListener('keydown', hotkey))
watch(query, () => { active.value = undefined }, { flush: 'sync' })
watch([open, selected, height, groups], measure, { flush: 'post' })
function resetAfterClose() {
  if (!open.value && props.resetOnClose) {
    history.value = []
    query.value = props.defaultQuery
    active.value = undefined
  }
}

defineExpose({ show: () => { open.value = true }, close: () => { open.value = false }, back })
</script>

<template>
  <div ref="root" class="sy-command">
    <slot name="trigger" :open="() => { open = true }" :expanded="open" />
    <SDialog
      v-model:open="open" class="sy-command__dialog" :data-backdrop="backdrop" :size="size" :title="title"
      :dismiss-label="dismissLabel" :close-on-backdrop="closeOnBackdrop" show-close-button @keydown.esc="escape" @close="resetAfterClose"
    >
      <slot name="header" :page="page.item" :back="back" />
      <div class="sy-command__page" :data-open="Boolean(page.item) || undefined" :inert="!page.item">
        <div class="sy-command__page-inner">
          <SButton size="sm" variant="ghost" @click="back">{{ backLabel }}</SButton>
          <SMotionText :value="page.item?.label ?? ''" />
        </div>
      </div>
      <div class="sy-command__input-group">
        <slot name="prefix" />
        <input
          ref="input" v-model="query" type="text" role="combobox" autocomplete="off" spellcheck="false"
          :autofocus="autoFocus" :placeholder="placeholder" :aria-label="inputLabel" aria-autocomplete="list"
          :aria-expanded="open" :aria-controls="listId" :aria-activedescendant="selected?.nodeId" @keydown="keyboard"
        >
        <div class="sy-command__clear" :data-visible="query !== '' || undefined" :inert="!query">
          <SButton size="sm" variant="ghost" @click="clear">{{ clearLabel }}</SButton>
        </div>
        <slot name="suffix" />
      </div>
      <div class="sy-command__body" :data-details="Boolean($slots.details) || undefined"
        :style="{ '--sy-command-results-height': `${Math.max(96, height ?? 96)}px` }">
        <div class="sy-command__results">
          <div
            :id="listId" ref="rail" class="sy-command__list" role="listbox" :aria-label="listLabel"
            :data-separators="showSeparators || undefined"
          >
            <span class="sy-command__indicator" aria-hidden="true" />
            <div v-for="(group, index) in groups" :key="group.id" class="sy-command__group" role="group" :aria-label="group.label">
              <div v-if="group.label" class="sy-command__group-label" aria-hidden="true">
                <slot name="group" :group="group" :index="index">{{ group.label }}</slot>
              </div>
              <div
                v-for="entry in group.items" :id="entry.nodeId" :key="entry.item.id"
                class="sy-command__item" role="option" :aria-selected="entry.nodeId === selected?.nodeId"
                :aria-disabled="entry.item.disabled || undefined" @pointermove="!entry.item.disabled && ($event.pointerType === 'mouse' || $event.pointerType === 'pen') && (active = entry.nodeId)"
                @mousedown.prevent @click="activate(entry)"
              >
                <slot name="item" :item="entry.item" :active="entry.nodeId === selected?.nodeId">
                  <span class="sy-command__item-copy">
                    <span>{{ entry.item.label }}</span>
                    <small v-if="entry.item.description">{{ entry.item.description }}</small>
                  </span>
                  <SKbd v-if="entry.item.shortcut?.length" :keys="entry.item.shortcut" />
                  <span v-if="entry.item.children?.length" class="sy-command__submenu" aria-hidden="true" />
                </slot>
              </div>
            </div>
          </div>
          <div v-if="!groups.length" class="sy-command__empty" role="status"><slot name="empty" :query="query">{{ emptyText }}</slot></div>
        </div>
        <aside v-if="$slots.details" class="sy-command__details"><slot name="details" :item="selected?.item" /></aside>
      </div>
      <div v-if="$slots.footer" class="sy-command__footer"><slot name="footer" :query="query" :page="page.item" /></div>
    </SDialog>
  </div>
</template>
