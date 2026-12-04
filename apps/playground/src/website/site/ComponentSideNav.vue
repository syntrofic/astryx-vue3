<script setup lang="ts">
/**
 * Component library side navigation. Mirrors the upstream docsite: one
 * hidden-header "Components" section, a search field, and collapsible
 * families that start closed (the family holding the current page opens
 * itself). The tree comes from data/componentSidebar.generated.json.
 */
import {computed, ref, watch} from 'vue';
import {SideNav, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {TextInput} from '@syntrofic/core/TextInput';
import tree from '../data/componentSidebar.generated.json';
import {useRoute} from '../router';
import {ICON_SEARCH} from './icons';

interface Node { label: string; href?: string; children?: Node[] }
const nodes = tree as Node[];
const {route} = useRoute();
const query = ref('');
const collapsed = ref<Record<string, boolean>>({});

const flat: Node[] = nodes.flatMap(n => (n.children ? n.children : [n]));
const results = computed(() => {
  const search = query.value.trim().toLowerCase();
  return search ? flat.filter(n => n.label.toLowerCase().includes(search)) : [];
});
const searching = computed(() => query.value.trim().length > 0);
const current = computed(() => (route.value.componentName ? `/components/${route.value.componentName}` : ''));
const isOverview = computed(() => route.value.page === 'components' && !route.value.componentName);

const holds = (n: Node) => !!n.children?.some(c => c.href === current.value);
watch(current, () => {
  const next = {...collapsed.value};
  for (const n of nodes) if (holds(n)) next[n.label + n.children!.length] = false;
  collapsed.value = next;
}, {immediate: true});
const keyOf = (n: Node) => n.label + (n.children?.length ?? 0);
const isCollapsed = (n: Node) => collapsed.value[keyOf(n)] ?? !holds(n);
const setCollapsed = (n: Node, value: boolean) => { collapsed.value = {...collapsed.value, [keyOf(n)]: value}; };
const hrefOf = (n: Node) => `#${n.href}`;
</script>

<template>
  <SideNav>
    <template #topContent>
      <div class="cd-sidenav-search">
        <TextInput v-model:value="query" label="Search components" is-label-hidden placeholder="Search components…">
          <template #start-icon><span class="cd-sidenav-search__icon" v-html="ICON_SEARCH" /></template>
        </TextInput>
      </div>
    </template>
    <SideNavSection title="Components" is-header-hidden>
      <template v-if="searching">
        <SideNavItem
          v-for="n in results"
          :key="n.href"
          :label="n.label"
          :href="hrefOf(n)"
          :is-selected="n.href === current" />
      </template>
      <template v-else>
        <template v-for="n in nodes" :key="keyOf(n)">
          <SideNavItem v-if="!n.children" :label="n.label" :href="hrefOf(n)" :is-selected="n.href === current || (n.href === '/components' && isOverview)" />
          <SideNavItem
            v-else
            :label="n.label"
            :collapsible="{
              isCollapsed: isCollapsed(n),
              onCollapsedChange: (value: boolean) => setCollapsed(n, value),
            }">
            <SideNavItem
              v-for="c in n.children"
              :key="c.href"
              :label="c.label"
              :href="hrefOf(c)"
              :is-selected="c.href === current" />
          </SideNavItem>
        </template>
      </template>
    </SideNavSection>
  </SideNav>
</template>

<style scoped>
.cd-sidenav-search { padding: 0; }
.cd-sidenav-search__icon { display: inline-flex; }
.cd-sidenav-search__icon :deep(svg) { width: 16px; height: 16px; }
</style>
