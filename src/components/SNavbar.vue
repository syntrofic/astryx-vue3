<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import SNavigationLink from '../internal/SNavigationLink.vue'
import { lockDocumentScroll } from '../internal/document-scroll'
import { useAppLayout, useShellCompact, type NavigationItem } from '../internal/shell-layout'

const props = withDefaults(defineProps<{
  items?: readonly NavigationItem[]
  label?: string
  brand?: string
  brandHref?: string
  menuLabel?: string
  defaultCurrent?: string
  currentPath?: string
  defaultMenuOpen?: boolean
  breakpoint?: number
  density?: 'compact' | 'comfortable'
  position?: 'static' | 'sticky' | 'floating'
  maxWidth?: string
  stickyOffset?: string
  hideOnScroll?: boolean
  scrollTarget?: HTMLElement | null
  lockScroll?: boolean
}>(), {
  items: () => [],
  label: 'Site navigation',
  menuLabel: 'Menu',
  breakpoint: 510,
  density: 'compact',
  position: 'static',
  stickyOffset: '0px',
})

const model = defineModel<string>()
const menuOpen = defineModel<boolean | undefined>('menuOpen', { default: undefined })
const emit = defineEmits<{ activate: [item: NavigationItem, event: MouseEvent] }>()
const app = useAppLayout()
const root = ref<HTMLElement | null>(null)
const menu = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const localCompact = useShellCompact(root, () => props.breakpoint)
const compact = computed(() => !!app?.compact.value || localCompact.value)
const menuId = useId()
const hidden = ref(false)
const focused = ref(false)
const opened = computed({
  get: () => menuOpen.value ?? props.defaultMenuOpen ?? false,
  set: (value: boolean) => { menuOpen.value = value },
})
const expanded = computed(() => compact.value && opened.value)
const current = computed(() => model.value ?? props.defaultCurrent)
const brandItem = computed<NavigationItem>(() => ({ id: 'brand', label: props.brand ?? '', href: props.brandHref }))
const scrollContainer = computed(() => props.scrollTarget ?? app?.scrollTarget.value ?? root.value?.ownerDocument.defaultView)

function isCurrent(item: NavigationItem) {
  return props.currentPath !== undefined ? item.href === props.currentPath : item.id === current.value
}

function activate(item: NavigationItem, event: MouseEvent) {
  emit('activate', item, event)
  if (event.defaultPrevented) return
  if (props.currentPath === undefined) model.value = item.id
  if (expanded.value) {
    trigger.value?.focus({ preventScroll: true })
    opened.value = false
  }
}

function focusChanged(event: FocusEvent) {
  focused.value = root.value?.contains(event.relatedTarget as Node | null) ?? false
}

watch([root, expanded, () => props.lockScroll], ([element, open, lock], _, onCleanup) => {
  if (!element || !open) return
  const document = element.ownerDocument
  const unlock = lock ? lockDocumentScroll(document) : undefined
  const outside = (event: PointerEvent) => {
    if (!event.composedPath().includes(element)) opened.value = false
  }
  const escape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !event.composedPath().includes(element)) return
    event.preventDefault()
    opened.value = false
    trigger.value?.focus()
  }
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('keydown', escape)
  onCleanup(() => {
    unlock?.()
    document.removeEventListener('pointerdown', outside, true)
    document.removeEventListener('keydown', escape)
  })
}, { flush: 'post' })

watch(compact, (isCompact, wasCompact) => {
  const active = root.value?.ownerDocument.activeElement
  if (!isCompact && wasCompact) {
    opened.value = false
    if (active === trigger.value || (active && menu.value?.contains(active))) {
      root.value?.querySelector<HTMLElement>('.sy-navbar__desktop [aria-current="page"], .sy-navbar__desktop .sy-navigation-link')?.focus()
    }
  } else if (isCompact && active?.closest('.sy-navbar__desktop') && root.value?.contains(active)) {
    trigger.value?.focus()
  }
}, { flush: 'post' })

watch([scrollContainer, () => props.hideOnScroll], ([target, enabled], _, onCleanup) => {
  hidden.value = false
  if (!target || !enabled) return
  const offset = () => 'scrollY' in target ? target.scrollY : target.scrollTop
  let last = offset()
  function onScroll() {
    const next = offset()
    if (Math.abs(next - last) < 5 && next > 0) return
    hidden.value = next > 32 && next > last
    last = next
  }
  target.addEventListener('scroll', onScroll, { passive: true })
  onCleanup(() => target.removeEventListener('scroll', onScroll))
}, { flush: 'post' })
</script>

<template>
  <nav
    ref="root"
    class="sy-navbar"
    :class="[`sy-navbar--${position}`, `sy-navbar--${density}`]"
    :data-compact="compact || undefined"
    :data-offscreen="(hidden && !expanded && !focused) || undefined"
    :style="{ '--sy-navbar-max-width': maxWidth, '--sy-navbar-offset': stickyOffset }"
    :aria-label="label"
    @focusin="focused = true"
    @focusout="focusChanged"
  >
    <div class="sy-navbar__bar">
      <div v-if="$slots.start || $slots.brand || brand" class="sy-navbar__start">
        <slot name="start" :compact="compact" />
        <slot name="brand" :compact="compact">
          <SNavigationLink v-if="brand && brandHref" class="sy-navbar__brand" :item="brandItem">{{ brand }}</SNavigationLink>
          <span v-else-if="brand" class="sy-navbar__brand">{{ brand }}</span>
        </slot>
      </div>
      <ul v-if="items.length || $slots.links" class="sy-navbar__desktop" :aria-hidden="compact || undefined" :inert="compact">
        <slot name="links" :items="items" :is-current="isCurrent" :activate="activate">
          <li v-for="item in items" :key="item.id">
            <SNavigationLink :item="item" :current="isCurrent(item)" @activate="activate">
              <slot name="item" :item="item" :compact="false">{{ item.label }}</slot>
            </SNavigationLink>
          </li>
        </slot>
      </ul>
      <div v-if="$slots.end || items.length || $slots.mobile" class="sy-navbar__actions">
        <slot name="end" :compact="compact" />
        <button
          v-if="items.length || $slots.mobile" ref="trigger" class="sy-navbar__toggle" type="button"
          :aria-controls="menuId" :aria-expanded="expanded" @click="opened = !opened"
        >{{ menuLabel }}</button>
      </div>
    </div>
    <div
      v-if="items.length || $slots.mobile" :id="menuId" ref="menu" class="sy-navbar__menu"
      :data-open="expanded || undefined" :inert="!expanded" :aria-hidden="!expanded || undefined"
    >
      <slot name="mobile" :items="items" :is-current="isCurrent" :activate="activate" :close="() => { opened = false }">
        <ul>
          <li v-for="item in items" :key="item.id">
            <SNavigationLink :item="item" :current="isCurrent(item)" @activate="activate">
              <slot name="item" :item="item" :compact="true">{{ item.label }}</slot>
            </SNavigationLink>
          </li>
        </ul>
      </slot>
    </div>
  </nav>
</template>
