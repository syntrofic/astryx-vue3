<script setup lang="ts">
import {CommandPalette, CommandPaletteInput} from '@syntrofic/core/CommandPalette';
import {searchEntry, siteSearch} from '../data/search';
import {navigate} from '../router';

const isOpen = defineModel<boolean>('isOpen', {required: true});

function select(path: string): void {
  isOpen.value = false;
  navigate(path);
}
</script>

<template>
  <CommandPalette
    v-model:is-open="isOpen"
    :search-source="siteSearch"
    value=""
    label="Search Astryx"
    empty-search-text="No matching guides, components, or templates."
    @value-change="select">
    <template #input>
      <CommandPaletteInput
        label="Search Astryx"
        placeholder="Search guides, components, and templates…" />
    </template>
    <template #item="{item}">
      <div class="site-search-result">
        <strong>{{ item.label }}</strong>
        <span>{{ searchEntry(item).group }} · {{ searchEntry(item).description }}</span>
      </div>
    </template>
  </CommandPalette>
</template>
