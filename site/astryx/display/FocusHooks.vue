<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref } from 'vue'
import { SButton, SCard, SIcon, SStack, SText, useGridFocus, useKeyboardHint, useListFocus, useToast, useTreeFocus, useTypeahead } from '../../../src'

defineProps<{ example: string }>()
const swatches = [
  ['Red', '#e5484d'], ['Tomato', '#f76b15'], ['Amber', '#ffc53d'], ['Lime', '#bdee63'], ['Green', '#30a46c'],
  ['Teal', '#12a594'], ['Cyan', '#00a2c7'], ['Blue', '#0090ff'], ['Indigo', '#3e63dd'], ['Violet', '#6e56cf'],
  ['Purple', '#8e4ec6'], ['Plum', '#ab4aba'], ['Pink', '#d6409f'], ['Brown', '#ad7f58'], ['Gray', '#8d8d8d'], ['Black', '#111111'],
]
const selectedColor = ref('Red')
const { gridRef, handleKeyDown: gridKeys, handleFocus: gridFocus } = useGridFocus({
  columns: 8, cellSelector: '[role="gridcell"]', getFocusTarget: cell => cell.querySelector('button'), hasRovingTabIndex: true,
})
const recent = ['Q3 roadmap.pdf', 'Budget 2026.xlsx', 'Offsite notes.docx', 'Launch checklist.md']
const { listRef: recentList, handleKeyDown: recentKeys, handleFocus: recentFocus } = useListFocus({
  itemSelector: 'button', orientation: 'vertical', wrap: true, hasHomeEnd: true, hasRovingTabIndex: true,
})
const toast = useToast()

const files = [{ name: 'src', children: ['index.ts', 'theme.ts'] }, { name: 'docs', children: ['intro.md', 'usage.md'] },
  { name: 'package.json' }, { name: 'README.md' }]
const expanded = ref(new Set(['src']))
const selectedFile = ref('')
const treeRows = computed(() => files.flatMap(({ name, children }) => {
  const item = { name, level: 1, folder: Boolean(children) }
  return expanded.value.has(name) ? [item, ...(children ?? []).map(name => ({ name, level: 2, folder: false }))] : [item]
}))
function toggleFolder(name: string) {
  if (!expanded.value.delete(name)) expanded.value.add(name)
}
const { treeRef, handleKeyDown: treeKeys, handleFocus: treeFocus } = useTreeFocus({
  hasRovingTabIndex: true,
  onToggleExpand: toggleFolder,
  onActivate: (_, name) => {
    if (!name || files.some(file => file.children && file.name === name)) return false
    selectedFile.value = name
    return true
  },
})
const countries = ['Belgium', 'Brazil', 'Bulgaria', 'Canada', 'Chile', 'Denmark', 'Éire', 'Finland']
const selectedCountry = ref('')
const countryFocus = useListFocus({ itemSelector: 'button', hasRovingTabIndex: true })
const countryList = countryFocus.listRef
const typeahead = useTypeahead({
  getItemLabels: () => countryFocus.getItems().map(item => item.textContent),
  onMatch: countryFocus.focusItem,
  getCurrentIndex: () => countryFocus.getItems().findIndex(item => item === item.ownerDocument.activeElement),
})
function countryKeys(event: KeyboardEvent) {
  if (typeahead.onKeyDown(event)) event.preventDefault()
  else countryFocus.handleKeyDown(event)
}
function countryBlur(event: FocusEvent) {
  if (!countryList.value?.contains(event.relatedTarget as Node | null)) typeahead.reset()
}
const rating = ref(0)
const hint = useKeyboardHint({ orientation: 'horizontal' })
const { HintElement } = hint
const ratingFocus = useListFocus({ itemSelector: '[role="radio"]', orientation: 'horizontal', wrap: false, hasHomeEnd: false })
const ratingList = ratingFocus.listRef
function ratingKeys(event: KeyboardEvent) {
  hint.onKeyDown(event)
  ratingFocus.handleKeyDown(event)
  if (event.defaultPrevented && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    rating.value = ratingFocus.getItems().findIndex(item => item === item.ownerDocument.activeElement) + 1
  }
}
</script>

<template>
  <SCard v-if="example === 'useGridFocusHookUsage'" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SText type="body">Selected: {{ selectedColor }}</SText>
      <div ref="gridRef" class="swatch-grid" role="grid" aria-label="Colors" @keydown="gridKeys" @focusin="gridFocus">
        <div v-for="(row, rowIndex) in [swatches.slice(0, 8), swatches.slice(8)]" :key="rowIndex" class="swatch-row" role="row">
          <div v-for="[name, color] in row" :key="name" role="gridcell" :aria-selected="name === selectedColor">
            <button type="button" class="swatch" :style="{ background: color }" :aria-label="name" :aria-pressed="name === selectedColor"
              :tabindex="!rowIndex && name === 'Red' ? 0 : -1" @click="selectedColor = name" />
          </div>
        </div>
      </div>
    </SStack>
  </SCard>
  <SCard v-else-if="example === 'useListFocusHookUsage'" :width="320" max-width="100%" :padding="8">
    <div ref="recentList" class="file-toolbar" role="toolbar" aria-label="Recent files" aria-orientation="vertical" @keydown="recentKeys" @focusin="recentFocus">
      <SButton v-for="(name, index) in recent" :key="name" :label="name" variant="ghost" :tabindex="index ? -1 : 0"
        @click="toast({ body: 'Demo: ' + name + ' would open here' })" />
    </div>
  </SCard>
  <SStack v-else-if="example === 'useTreeFocusHookUsage'" direction="vertical" :gap="12" :width="240">
    <div ref="treeRef" role="tree" aria-label="Files" class="example-tree" @keydown="treeKeys" @focusin="treeFocus">
      <div v-for="(row, index) in treeRows" :key="row.name" role="treeitem" :aria-level="row.level" :data-tree-id="row.name"
        :aria-expanded="row.folder ? expanded.has(row.name) : undefined" :aria-selected="row.folder ? undefined : selectedFile === row.name"
        :tabindex="index ? -1 : 0" :style="{ paddingInlineStart: row.folder ? '0px' : row.level === 1 ? '20px' : '40px' }"
        @click="row.folder ? toggleFolder(row.name) : (selectedFile = row.name)">
        <SIcon v-if="row.folder" :name="expanded.has(row.name) ? 'chevronDown' : 'chevron'" :mirror="!expanded.has(row.name)" size="sm" />
        <SText type="body">{{ row.name }}</SText>
      </div>
    </div>
    <SText type="supporting">Open file: {{ selectedFile || 'none' }}</SText>
  </SStack>
  <SStack v-else-if="example === 'useTypeaheadHookUsage'" direction="vertical" :gap="12" align="start">
    <div ref="countryList" class="country-list" role="group" aria-label="Country"
      @keydown="countryKeys" @focusin="countryFocus.handleFocus" @focusout="countryBlur">
      <SButton v-for="(country, index) in countries" :key="country" :label="country" variant="ghost" :aria-pressed="selectedCountry === country"
        :tabindex="index ? -1 : 0" @click="selectedCountry = country" />
    </div>
    <SText type="supporting">Selected: {{ selectedCountry || 'none' }}</SText>
  </SStack>
  <SCard v-else :padding="16">
    <div ref="ratingList" class="rating-row" role="radiogroup" aria-label="Rating" @focusin="hint.onFocus" @focusout="hint.onBlur" @keydown="ratingKeys">
      <SButton v-for="star in 5" :key="star" role="radio" :aria-checked="rating === star" :tabindex="star === Math.max(rating, 1) ? 0 : -1"
        :label="star === 1 ? '1 star' : star + ' stars'" :icon="star <= rating ? 'template:24-solid:star' : 'template:star'"
        variant="ghost" icon-only @click="rating = star" />
      <HintElement />
    </div>
  </SCard>
</template>

<style scoped>
.swatch-grid, .file-toolbar, .example-tree, .country-list { display: grid; gap: 4px; }
.file-toolbar, .country-list { justify-items: start; }
.swatch-row, .rating-row { display: flex; align-items: center; gap: 4px; }
.swatch {
  display: block;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px var(--sy-astryx-color-border-emphasized);
  cursor: pointer;
}
.example-tree [role='treeitem'] {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-block: 2px;
  border-radius: 4px;
  cursor: pointer;
}
.example-tree [aria-selected='true'] { background: var(--sy-accent-soft); }
</style>
