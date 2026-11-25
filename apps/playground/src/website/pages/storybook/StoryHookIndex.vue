<script setup lang="ts">
import {computed, onMounted, ref, shallowRef} from 'vue';
import {Heading} from '@syntrofic/core/Text';
import {storyPath} from './storyCatalog';
import {loadStoryHookGroups, type StoryHookGroup} from './storyDocs';

const query = ref('');
const groups = shallowRef<readonly StoryHookGroup[]>();
const loadFailed = ref(false);
const matches = computed(() => {
  const term = query.value.trim().toLowerCase();
  return (groups.value ?? []).flatMap(group => {
    const hooks = group.hooks.filter(name => `${group.package} ${name}`.toLowerCase().includes(term));
    return hooks.length ? [{...group, hooks}] : [];
  });
});

onMounted(async () => {
  try {
    groups.value = await loadStoryHookGroups();
  } catch {
    loadFailed.value = true;
  }
});
</script>

<template>
  <p v-if="loadFailed" role="status">The hook reference could not be loaded.</p>
  <p v-else-if="!groups" role="status">Loading hook reference…</p>
  <div v-else class="story-hook-index">
    <label>
      Find a hook
      <input v-model="query" type="search" />
    </label>
    <p v-if="!matches.length" role="status">No matching hooks.</p>
    <section v-for="group in matches" :key="group.package">
      <Heading :level="3">@syntrofic/{{ group.package }}</Heading>
      <ul>
        <li v-for="hook in group.hooks" :key="hook">
          <a class="s-text-link" :href="`#${storyPath('HookReference', 'docs')}/${group.package}/${encodeURIComponent(hook)}`">{{ hook }}</a>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.story-hook-index {display: grid; gap: var(--spacing-4);}
.story-hook-index label {display: grid; gap: var(--spacing-1); max-inline-size: 24rem;}
.story-hook-index input {padding: var(--spacing-1); border: 1px solid var(--color-border); border-radius: var(--radius-element); color: var(--color-text-primary); background: var(--color-background-surface);}
.story-hook-index ul {display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: var(--spacing-1) var(--spacing-3); margin: var(--spacing-2) 0 0; padding: 0; list-style: none;}
.story-hook-index a {overflow-wrap: anywhere;}
</style>
