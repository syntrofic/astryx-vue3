<script setup lang="ts">
/**
 * Docs side navigation. The tree (four hidden-header sections: the two
 * top-level pages, then Guide / Foundations / Libraries as collapsible
 * families) is data/docsSidebar.generated.json. Top-level families start
 * expanded; nested families open when they hold the current page.
 */
import {ref, watch} from 'vue';
import {SideNav, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import groupsData from '../../data/docsSidebar.generated.json';

interface Node { label: string; href?: string; children?: Node[] }
const groups = groupsData as Node[][];

const props = defineProps<{
  /** Current docs slug (canonical), or `changelog`. */
  currentSlug: string;
}>();

const currentHref = () => (props.currentSlug === 'changelog' ? '/changelog' : `/docs/${props.currentSlug}`);
const keyOf = (n: Node) => `${n.label}|${n.children?.length ?? 0}`;
const holds = (n: Node): boolean =>
  !!n.children?.some(c => c.href === currentHref() || holds(c));

/** Explicit toggles; absent keys fall back to the default for the level. */
const toggled = ref<Record<string, boolean>>({});
watch(() => props.currentSlug, () => {
  const next = {...toggled.value};
  const visit = (nodes: Node[]) => {
    for (const n of nodes) {
      if (n.children && holds(n)) next[keyOf(n)] = false;
      if (n.children) visit(n.children);
    }
  };
  groups.forEach(visit);
  toggled.value = next;
}, {immediate: true});

const isCollapsed = (n: Node, topLevel: boolean) => toggled.value[keyOf(n)] ?? (topLevel ? false : !(holds(n) || (!!n.href && n.href === currentHref())));
const setCollapsed = (n: Node, value: boolean) => { toggled.value = {...toggled.value, [keyOf(n)]: value}; };
const hrefOf = (n: Node) => `#${n.href}`;
</script>

<template>
  <SideNav width="260" class="docs-sidenav">
    <SideNavSection v-for="(items, gi) in groups" :key="gi" title="Documentation" is-header-hidden>
      <template v-for="n in items" :key="keyOf(n)">
        <SideNavItem v-if="!n.children" :label="n.label" :href="hrefOf(n)" :is-selected="n.href === currentHref()" />
        <SideNavItem
          v-else
          :label="n.label"
          :href="n.href ? hrefOf(n) : undefined"
          :is-selected="!!n.href && n.href === currentHref()"
          :collapsible="{isCollapsed: isCollapsed(n, true), onCollapsedChange: (v: boolean) => setCollapsed(n, v)}">
          <template v-for="c in n.children" :key="keyOf(c)">
            <SideNavItem v-if="!c.children" :label="c.label" :href="hrefOf(c)" :is-selected="c.href === currentHref()" />
            <SideNavItem
              v-else
              :label="c.label"
              :href="c.href ? hrefOf(c) : undefined"
              :is-selected="!!c.href && c.href === currentHref()"
              :collapsible="{isCollapsed: isCollapsed(c, false), onCollapsedChange: (v: boolean) => setCollapsed(c, v)}">
              <SideNavItem
                v-for="g in c.children"
                :key="keyOf(g)"
                :label="g.label"
                :href="hrefOf(g)"
                :is-selected="g.href === currentHref()" />
            </SideNavItem>
          </template>
        </SideNavItem>
      </template>
    </SideNavSection>
  </SideNav>
</template>
