import { computed, inject, onMounted, onScopeDispose, ref, watch, type InjectionKey, type Ref } from 'vue'
import { routerContext, type RouterConfig } from './router'

export interface NavigationItem {
  id: string
  label: string
  href?: string
  target?: string
  disabled?: boolean
  shortLabel?: string
  children?: readonly NavigationItem[]
}

export interface SidebarGroup {
  id: string
  label?: string
  items: readonly NavigationItem[]
  collapsible?: boolean
  defaultExpanded?: boolean
}

export interface SidebarPage {
  id: string
  groups: readonly SidebarGroup[]
}

export interface AppLayoutControls {
  compact: Readonly<Ref<boolean>>
  sidebarOpen: Readonly<Ref<boolean>>
  sidebarCollapsed: Readonly<Ref<boolean>>
  asideOpen: Readonly<Ref<boolean>>
  scrollTarget: Readonly<Ref<HTMLElement | null>>
  sidebarId: Readonly<Ref<string | undefined>>
  asideId: Readonly<Ref<string | undefined>>
  toggleSidebar: () => void
  toggleAside: () => void
}

export const appLayoutContext: InjectionKey<AppLayoutControls> = Symbol('app-layout')

export function useAppLayout() {
  return inject(appLayoutContext, null)
}

export function useShellRouter(local: () => RouterConfig | undefined) {
  const inherited = inject(routerContext, null)
  return computed(() => local() ?? inherited)
}

export function useShellMeasurement(root: Ref<HTMLElement | null>, measure: (element: HTMLElement) => number) {
  const size = ref<number>()
  watch(root, (element, _, onCleanup) => {
    const view = element?.ownerDocument.defaultView
    if (!element || !view) {
      size.value = undefined
      return
    }
    size.value = measure(element)
    let frame = 0
    const observer = new ResizeObserver(() => {
      view.cancelAnimationFrame(frame)
      frame = view.requestAnimationFrame(() => { size.value = measure(element) })
    })
    observer.observe(element)
    onCleanup(() => {
      observer.disconnect()
      view.cancelAnimationFrame(frame)
    })
  }, { flush: 'post' })
  return size
}

export function useShellCompact(root: Ref<HTMLElement | null>, breakpoint: () => number) {
  const width = useShellMeasurement(root, element => element.clientWidth)
  return computed(() => width.value !== undefined && width.value < breakpoint())
}

export function useShellPreference<T>(
  root: Ref<HTMLElement | null>,
  key: () => string | undefined,
  value: Ref<T | undefined>,
  fallback: () => T,
  deserialize: (raw: string) => T | undefined,
) {
  const saved = ref<T>()
  let mounted = false
  const state = computed({
    get: () => value.value ?? saved.value ?? fallback(),
    set(next: T) {
      saved.value = next
      value.value = next
    },
  })
  const storage = () => root.value?.ownerDocument.defaultView?.localStorage
  const restore = () => {
    saved.value = undefined
    const name = key()
    if (!mounted || !name || value.value !== undefined) return
    try {
      const serialized = storage()?.getItem(name)
      if (serialized != null) saved.value = deserialize(serialized)
    } catch { /* Storage is optional for private or sandboxed documents. */ }
  }
  onMounted(() => {
    mounted = true
    restore()
  })
  watch(key, restore)
  watch(state, next => {
    const name = key()
    if (!mounted || !name) return
    try { storage()?.setItem(name, JSON.stringify(next)) } catch { /* Keep the in-memory state. */ }
  }, { flush: 'post' })
  return state
}

export function parseShellBoolean(value: string) {
  if (value === 'true') return true
  if (value === 'false') return false
}

export function parseShellWidth(value: string) {
  const width = Number(value)
  if (Number.isFinite(width) && width > 0) return width
}

export function useShellShortcut(
  root: Ref<HTMLElement | null>,
  shortcut: () => string | false,
  toggle: () => void,
) {
  let document: Document | undefined
  function handle(event: KeyboardEvent) {
    const combo = shortcut()
    const focused = event.target as HTMLElement | null
    if (!combo || event.defaultPrevented || event.repeat || event.isComposing || !focused ||
      !root.value?.contains(focused) || focused.closest('button[disabled], input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return
    const tokens = combo.toLowerCase().split('+').map(part => part.trim())
    const key = tokens.pop()
    const apple = /Mac|iPod|iPhone|iPad/.test(document?.defaultView?.navigator.platform ?? '')
    const mod = tokens.includes('mod')
    if (event.key.toLowerCase() !== key ||
      event.metaKey !== (tokens.includes('meta') || (mod && apple)) ||
      event.ctrlKey !== (tokens.includes('ctrl') || (mod && !apple)) ||
      event.shiftKey !== tokens.includes('shift') ||
      event.altKey !== tokens.includes('alt')) return
    event.preventDefault()
    toggle()
  }
  onMounted(() => {
    document = root.value?.ownerDocument
    document?.addEventListener('keydown', handle)
  })
  onScopeDispose(() => document?.removeEventListener('keydown', handle))
}
