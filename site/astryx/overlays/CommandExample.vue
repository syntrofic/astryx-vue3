<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SCommand, SCommandGroup, SCommandInput, SCommandItem, SCommandList, SKbd, SText, useToast } from '../../../src'
import type { CommandItem } from '../../../src'

const props = defineProps<{ example: string }>()
const nav = [
  { id: 'home', label: 'Home' }, { id: 'settings', label: 'Settings' }, { id: 'profile', label: 'Profile' },
  { id: 'dashboard', label: 'Dashboard' }, { id: 'help', label: 'Help' },
]
const files = [
  { id: 'readme', label: 'README.md' }, { id: 'package', label: 'package.json' }, { id: 'tsconfig', label: 'tsconfig.json' },
  { id: 'index', label: 'src/index.ts' }, { id: 'app', label: 'src/App.tsx' },
]
const fileActions = [
  { id: 'new-file', label: 'New File' }, { id: 'open-recent', label: 'Open Recent' }, { id: 'save-all', label: 'Save All' },
]
const showcaseGroups = [
  { id: 'index', label: 'index.tsx', group: 'Recent Files' },
  { id: 'app', label: 'App.tsx', group: 'Recent Files' },
  { id: 'settings', label: 'Open Settings', group: 'Commands' },
  { id: 'terminal', label: 'Toggle Terminal', group: 'Commands' },
  { id: 'theme', label: 'Color Theme', group: 'Preferences' },
  { id: 'font', label: 'Font Size', group: 'Preferences' },
]
const keyItems = [
  { id: 'save', label: 'Save File', shortcut: ['mod', 's'] },
  { id: 'find', label: 'Find in Files', shortcut: ['mod', 'shift', 'f'] },
  { id: 'palette', label: 'Command Palette', shortcut: ['mod', 'shift', 'p'] },
  { id: 'terminal', label: 'Toggle Terminal', shortcut: ['ctrl', '\x60'] },
  { id: 'sidebar', label: 'Toggle Sidebar', shortcut: ['mod', 'b'] },
]
const richItems = [
  { id: 'settings', label: 'Open Settings', group: 'Navigation', shortcut: ['mod', ','] },
  { id: 'profile', label: 'View Profile', group: 'Navigation' },
  { id: 'new-file', label: 'Create New File', group: 'Actions', shortcut: ['mod', 'n'] },
  { id: 'search', label: 'Search Files', group: 'Actions', shortcut: ['mod', 'p'] },
]
const paletteItems = [
  { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }, { id: 'system', label: 'System' },
]
const customInput = computed(() => props.example.startsWith('CommandPaletteInput'))
const picker = computed(() => props.example === 'CommandPalettePickerMode')
const remote = computed(() => props.example === 'CommandPaletteAsyncSearch')
const selection = ref('light')
const items = computed<CommandItem[]>(() => {
  if (customInput.value) return nav.filter(item => item.id !== 'dashboard')
  if (props.example.startsWith('CommandPaletteEmpty') || remote.value) return []
  if (props.example.startsWith('CommandPaletteFooter')) return fileActions
  switch (props.example) {
    case 'CommandPaletteAutoGrouped': return [
      { ...nav[0], group: 'Navigation' }, { ...nav[1], group: 'Navigation' },
      { id: 'new-file', label: 'New File', group: 'Actions' }, { id: 'save', label: 'Save', group: 'Actions' },
    ]
    case 'CommandPaletteCustomFooter': return nav.slice(0, 2)
    case 'CommandPaletteGroupShowcase': return showcaseGroups
    case 'CommandPaletteItemShowcase': return keyItems
    case 'CommandPalettePickerMode': return paletteItems
    case 'CommandPaletteRichItems': return richItems
    default: return nav
  }
})
const message = computed(() => {
  if (remote.value) return 'Type a filename to search'
  if (props.example === 'CommandPaletteEmptyBasic') return 'No commands available'
  if (props.example === 'CommandPaletteEmptyShowcase') return 'No commands available yet'
})
const footer = computed(() => props.example === 'CommandPaletteCustomFooter' ? 'Pro tip: use ⌘K to open anywhere'
  : props.example === 'CommandPaletteFooterShowcase' ? 'Tip: Press ⌘K anywhere to open the command palette' : '')
function search(query: string, signal: AbortSignal) {
  return new Promise<CommandItem[]>(resolve => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve(files.filter(file => file.label.toLowerCase().includes(query.toLowerCase())))
    }, 400)
    function abort() { clearTimeout(timer); resolve([]) }
    if (signal.aborted) abort()
    else signal.addEventListener('abort', abort, { once: true })
  })
}

type StandaloneItem = CommandItem & { active?: boolean; selected?: boolean; result?: string }
const basicNav: StandaloneItem[] = [
  { id: 'home', label: 'Go Home', result: 'Demo: Home would open here' },
  { id: 'settings', label: 'Open Settings', result: 'Demo: settings would open here' },
  { id: 'profile', label: 'View Profile', result: 'Demo: your profile would open here' },
]
const actions: StandaloneItem[] = [
  { id: 'new-file', label: 'New File', result: 'Demo: a new file would be created here' },
  { id: 'save-all', label: 'Save All', result: 'Demo: all files would be saved here' },
]
const groups = computed<{ label?: string; options: StandaloneItem[] }[] | undefined>(() => {
  switch (props.example) {
    case 'CommandPaletteGroupBasic': return [
      { label: 'Navigation', options: [
        { ...basicNav[0], label: 'Go to Home' },
        { id: 'dashboard', label: 'Go to Dashboard', result: 'Demo: the dashboard would open here' },
      ] },
      { label: 'Actions', options: actions },
    ]
    case 'CommandPaletteItemBasic': return [{ options: [
      fileActions[0], { ...fileActions[1], active: true }, fileActions[2], { id: 'publish', label: 'Publish (disabled)', disabled: true },
    ] }]
    case 'CommandPaletteListBasic': return [{ options: [
      basicNav[0], { ...basicNav[1], active: true }, { ...basicNav[2], selected: true },
      { id: 'help', label: 'Help (unavailable)', disabled: true },
    ] }]
    case 'CommandPaletteListShowcase': return [
      { label: 'Navigation', options: basicNav },
      { label: 'Actions', options: [
        actions[0], { id: 'search', label: 'Search Files', active: true, result: 'Demo: file search would open here' }, actions[1],
      ] },
    ]
  }
})
const toast = useToast()
function select(result?: string) { if (result) toast({ body: result }) }
</script>

<template>
  <SCommandList v-if="groups" label="Commands">
    <template v-for="(group, index) in groups" :key="group.label ?? index">
      <component :is="group.label ? SCommandGroup : 'div'" :label="group.label">
        <SCommandItem v-for="item in group.options" :key="item.id" :item="item" :active="item.active"
          :selected="item.selected" @select="select(item.result)" />
      </component>
    </template>
  </SCommandList>
  <SCommand v-else v-model="selection" title="Command palette" inline :items="items" :picker="picker"
    :search="remote ? search : undefined" :search-delay="0" :bootstrap-text="message"
    :empty-text="remote ? 'No files found' : 'No commands found'">
    <template v-if="customInput || remote" #input>
      <SCommandInput :label="remote ? 'Search files' : 'Search commands'"
        :placeholder="remote ? 'Search files...' : 'Search commands, files, or actions...'">
        <template v-if="customInput" #end><SKbd keys="mod+k" /></template>
      </SCommandInput>
    </template>
    <template v-if="footer" #footer><SText type="supporting" color="secondary">{{ footer }}</SText></template>
  </SCommand>
</template>
