<script setup lang="ts">
import {computed, ref} from 'vue';
import {TextInput} from '@syntrofic/core/TextInput';
import {Text} from '@syntrofic/core/Text';
import {getComponentSidebarData, type SidebarEntry, type SidebarItem} from '../../data/componentLibrary';
import {useRoute} from '../../router';

const data = getComponentSidebarData();
const {path} = useRoute();
const query = ref('');

function itemLabel(item: SidebarItem) {
  return item.type === 'entry' ? item.displayName : item.displayName;
}
function itemEntries(item: SidebarItem): SidebarEntry[] {
  return item.type === 'entry' ? [item] : item.entries;
}
const flat = computed(() => [
  ...data.componentItems.flatMap(itemEntries),
  ...data.utilities,
  ...data.canaryCategories.flatMap(category => [...category.componentItems.flatMap(itemEntries), ...category.utilities]),
]);
const results = computed(() => {
  const search = query.value.trim().toLowerCase();
  if (!search) return [];
  return flat.value.filter(entry => entry.displayName.toLowerCase().includes(search) || entry.name.toLowerCase().includes(search));
});
const searching = computed(() => query.value.trim().length > 0);
function isActive(entry: SidebarEntry) {
  return path.value.split('?')[0] === `/components/${entry.name}`;
}
</script>

<template>
  <nav class="cd-sidebar" aria-label="Components">
    <div class="cd-sidebar-search">
      <TextInput v-model:value="query" label="Search components" is-label-hidden placeholder="Search components" size="sm" />
    </div>
    <a v-if="!searching" class="cd-sidebar-link" href="#/components" :aria-current="path.split('?')[0] === '/components' ? 'page' : undefined">Overview</a>
    <template v-if="searching">
      <a
        v-for="entry in results"
        :key="`${entry.packageName}/${entry.name}`"
        class="cd-sidebar-link"
        :class="{'is-active': isActive(entry)}"
        :href="entry.href"
        :aria-current="isActive(entry) ? 'page' : undefined">{{ entry.displayName }}</a>
      <Text v-if="!results.length" type="supporting" color="secondary">No components found.</Text>
    </template>
    <template v-else>
      <template v-for="item in data.componentItems" :key="item.type === 'entry' ? item.name : item.label">
        <a
          v-if="item.type === 'entry'"
          class="cd-sidebar-link"
          :class="{'is-active': isActive(item)}"
          :href="item.href"
          :aria-current="isActive(item) ? 'page' : undefined">{{ item.displayName }}</a>
        <details v-else class="cd-sidebar-group" open>
          <summary>{{ itemLabel(item) }}</summary>
          <a
            v-for="entry in item.entries"
            :key="entry.name"
            class="cd-sidebar-link cd-sidebar-child"
            :class="{'is-active': isActive(entry)}"
            :href="entry.href"
            :aria-current="isActive(entry) ? 'page' : undefined">{{ entry.displayName }}</a>
        </details>
      </template>
      <details v-if="data.utilities.length" class="cd-sidebar-group cd-sidebar-utilities">
        <summary>Utilities</summary>
        <a
          v-for="entry in data.utilities"
          :key="entry.name"
          class="cd-sidebar-link cd-sidebar-child"
          :class="{'is-active': isActive(entry)}"
          :href="entry.href"
          :aria-current="isActive(entry) ? 'page' : undefined">{{ entry.displayName }}</a>
      </details>
      <section v-if="data.canaryCategories.length" class="cd-canary-section">
        <Text type="supporting" weight="semibold" color="secondary">Canary components</Text>
        <details v-for="category in data.canaryCategories" :key="category.packageName" class="cd-sidebar-group">
          <summary>{{ category.displayName }}</summary>
          <template v-for="item in category.componentItems" :key="item.type === 'entry' ? item.name : item.label">
            <a v-if="item.type === 'entry'" class="cd-sidebar-link cd-sidebar-child" :class="{'is-active': isActive(item)}" :href="item.href">{{ item.displayName }}</a>
            <details v-else class="cd-sidebar-group cd-sidebar-nested">
              <summary>{{ item.displayName }}</summary>
              <a v-for="entry in item.entries" :key="entry.name" class="cd-sidebar-link cd-sidebar-grandchild" :class="{'is-active': isActive(entry)}" :href="entry.href">{{ entry.displayName }}</a>
            </details>
          </template>
          <details v-if="category.utilities.length" class="cd-sidebar-group cd-sidebar-nested">
            <summary>Utilities</summary>
            <a v-for="entry in category.utilities" :key="entry.name" class="cd-sidebar-link cd-sidebar-grandchild" :class="{'is-active': isActive(entry)}" :href="entry.href">{{ entry.displayName }}</a>
          </details>
        </details>
      </section>
    </template>
  </nav>
</template>

<style scoped>
.cd-sidebar {
  position: sticky;
  top: calc(var(--appshell-header-height, 48px) + 20px);
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 240px;
  max-height: calc(100vh - 88px);
  overflow: auto;
  flex: 0 0 240px;
  padding-right: var(--spacing-3);
}
.cd-sidebar-search { margin-bottom: var(--spacing-3); }
.cd-sidebar-link {
  display: block;
  border-radius: var(--radius-control);
  color: var(--color-text-secondary);
  font-size: var(--font-size-supporting);
  line-height: 20px;
  padding: 5px 8px;
  text-decoration: none;
}
.cd-sidebar-link:hover { background: var(--color-background-muted); color: var(--color-text-primary); }
.cd-sidebar-link.is-active, .cd-sidebar-link[aria-current='page'] { color: var(--color-text-primary); font-weight: 600; background: var(--color-background-muted); }
.cd-sidebar-child { padding-left: 20px; }
.cd-sidebar-grandchild { padding-left: 34px; }
.cd-sidebar-group { margin: 0; }
.cd-sidebar-group summary {
  cursor: pointer;
  list-style-position: inside;
  border-radius: var(--radius-control);
  color: var(--color-text-secondary);
  font-size: var(--font-size-supporting);
  line-height: 20px;
  padding: 5px 8px;
}
.cd-sidebar-group summary:hover { background: var(--color-background-muted); color: var(--color-text-primary); }
.cd-sidebar-utilities:not([open]) { margin-top: 2px; }
.cd-canary-section {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: var(--spacing-4);
  border-top: 1px solid var(--color-border-subtle);
  padding-top: var(--spacing-3);
}
@media (max-width: 900px) {
  .cd-sidebar {
    position: static;
    width: 100%;
    flex-basis: auto;
    max-height: none;
    padding-right: 0;
  }
}
</style>
