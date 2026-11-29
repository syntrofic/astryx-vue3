<script setup lang="ts">
/**
 * 文档侧栏 —— 移植上游 apps/docsite 的 DocsSidebarItems 行为：
 * - Documentation 平铺两项（Getting Started、What's New）
 * - Guide / Foundations / Libraries / Canary libraries 分组（默认展开）
 * - 有子项的条目可折叠；进入子页时父项自动展开，手动折叠保持到下次导航
 */
import {computed, ref, watch} from 'vue';
import {SideNav, SideNavItem, SideNavSection} from '@syntrofic/core/SideNav';
import {docsSidebarGroups, type DocsNavItem} from './docsNav';
import {FlaskConical} from './lucideIcons';

const props = defineProps<{
  /** 当前 docs 页 slug（canonical），或 changelog 等。 */
  currentSlug: string;
}>();

const data = computed(() => docsSidebarGroups());

/* ---- 折叠状态（上游：路径变化时若当前页是某父项的子项则强制展开父项） ---- */
const collapsed = ref<Record<string, boolean>>({});

function itemContainsSlug(item: DocsNavItem, slug: string): boolean {
  return item.slug === slug || item.children.some(child => child.slug === slug);
}

watch(
  () => props.currentSlug,
  slug => {
    for (const group of data.value.groups) {
      for (const item of group.items) {
        if (item.children.length > 0 && item.slug !== slug && itemContainsSlug(item, slug)) {
          collapsed.value = {...collapsed.value, [item.slug]: false};
        }
      }
    }
  },
  {immediate: true},
);

function setCollapsed(slug: string, value: boolean) {
  collapsed.value = {...collapsed.value, [slug]: value};
}

function isSelected(item: DocsNavItem): boolean {
  return item.slug === props.currentSlug;
}
</script>

<template>
  <SideNav width="260" class="docs-sidenav">
    <SideNavSection label="Documentation" :collapsible="false">
      <SideNavItem
        v-for="item in data.documentation"
        :key="item.slug"
        :label="item.label"
        :href="item.href"
        :is-selected="item.slug === 'changelog' ? currentSlug === 'changelog' : isSelected(item)" />
    </SideNavSection>
    <SideNavSection
      v-for="group in data.groups"
      :key="group.id"
      :label="group.label"
      :collapsible="true"
      :default-is-collapsed="false">
      <template v-for="item in group.items" :key="item.slug">
        <SideNavItem
          v-if="item.children.length > 0"
          :label="item.label"
          :href="item.href"
          :is-selected="isSelected(item)"
          :collapsible="{
            isCollapsed: collapsed[item.slug] ?? true,
            onCollapsedChange: (value: boolean) => setCollapsed(item.slug, value),
          }">
          <SideNavItem
            v-for="child in item.children"
            :key="child.slug"
            :label="child.label"
            :href="child.href"
            :is-selected="isSelected(child)" />
        </SideNavItem>
        <SideNavItem
          v-else
          :label="item.label"
          :href="item.href"
          :is-selected="isSelected(item)">
          <template v-if="group.id === 'canary'" #endContent>
            <component :is="FlaskConical" class="docs-canary-flask" />
          </template>
        </SideNavItem>
      </template>
    </SideNavSection>
  </SideNav>
</template>

<style scoped>
.docs-canary-flask {
  width: 14px;
  height: 14px;
  color: var(--color-text-secondary);
}
</style>
