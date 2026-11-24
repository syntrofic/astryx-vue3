<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { ref } from 'vue'
import {
  SButton, SContextMenu, SContextMenuItem, SDropdown, SIcon, SMenuCheckboxItem, SMenuItem, SMenuRadioGroup,
  SMenuRadioItem, SMenuSection, SMenuSubmenu, SSeparator, SStack, SText, useMediaQuery,
} from '../../../src'

defineProps<{ example: string }>()
const last = ref('')
const model = ref('balanced')
const notify = ref(true)
const retry = ref(false)
const mobile = useMediaQuery('(max-width: 639px) and (pointer: coarse) and (hover: none)')
const actions = [
  { id: 'Edit project', label: 'Edit project', icon: 'template:pencil-square' },
  { id: 'Duplicate project', label: 'Duplicate project', icon: 'copy' },
  { id: 'Share project', label: 'Share project', icon: 'template:share' },
  { id: 'Archive project', label: 'Archive project', icon: 'template:archive-box' },
]
const descriptions = [
  { label: 'Edit', description: 'Modify this item', icon: 'template:lucide:square-pen' },
  { label: 'Duplicate', description: 'Create a copy', icon: 'copy' },
  { label: 'Share', icon: 'template:lucide:share-2' },
  { label: 'Delete', description: 'This action cannot be undone', icon: 'trash' },
]
const models = ['Fast', 'Balanced', 'Thorough']
</script>

<template>
  <SContextMenu v-if="example === 'ContextMenuItemShowcase'" label="Item actions">
    <template #trigger><div class="context-trigger">Right-click this area</div></template>
    <SContextMenuItem v-for="item in descriptions" :key="item.label" v-bind="item" />
  </SContextMenu>
  <SStack v-else-if="example === 'DropdownMenuBottomSheet'" direction="vertical" :gap="12" align="start">
    <SDropdown label="Project actions" :items="actions" :presentation="mobile ? 'bottom-sheet' : 'popover'" @action="last = $event" />
    <SText v-if="last" type="supporting">Last action: {{ last }}</SText>
  </SStack>
  <SStack v-else-if="example === 'DropdownMenuWithSubmenu'" direction="vertical" :gap="12" align="start">
    <SDropdown label="Actions" presentation="popover">
      <template #trigger><SButton label="Actions" variant="secondary" /></template>
      <SMenuItem label="Rename" icon="template:pencil" @select="last = 'Rename'" />
      <SMenuSubmenu label="Move to">
        <template #label><SIcon name="folder" size="sm" /> Move to</template>
        <SMenuItem v-for="item in ['Projects', 'Archive', 'Trash']" :key="item" :label="item" @select="last = 'Move to ' + item" />
      </SMenuSubmenu>
      <SMenuItem label="Delete" icon="trash" @select="last = 'Delete'" />
    </SDropdown>
    <SText v-if="last" type="supporting">Last action: {{ last }}</SText>
  </SStack>
  <SDropdown v-else-if="example === 'DropdownMenuGroupWithSelectable'" label="Run settings" presentation="popover">
    <template #trigger><SButton label="Run settings" variant="secondary" /></template>
    <SMenuSection label="Model">
      <SMenuRadioGroup v-model="model" label="Model">
        <SMenuRadioItem v-for="label in models" :key="label" :label="label" :value="label.toLowerCase()" />
      </SMenuRadioGroup>
    </SMenuSection>
    <SSeparator />
    <SMenuSection label="On completion">
      <SMenuCheckboxItem v-model="notify" label="Notify me" />
      <SMenuCheckboxItem v-model="retry" label="Retry on failure" />
    </SMenuSection>
  </SDropdown>
  <SDropdown v-else label="Actions" presentation="popover">
    <template #trigger><SButton label="Actions" variant="secondary" /></template>
    <SMenuItem v-for="item in descriptions" :key="item.label" v-bind="item" />
  </SDropdown>
</template>

<style scoped>
.context-trigger {
  padding: 48px;
  border: 2px dashed var(--sy-border);
  border-radius: 8px;
  color: var(--sy-text-muted);
  text-align: center;
  user-select: none;
}
</style>
