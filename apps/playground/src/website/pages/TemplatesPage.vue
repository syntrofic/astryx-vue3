<script setup lang="ts">
/**
 * 官网 Templates 页：复刻官方「Templates」筛选 + 3 列预览卡布局。
 *
 * 模板元数据来自本地 CLI。已移植模板有可运行的预览路由。
 */
import {computed, ref, watch} from 'vue';
import {templateSection, useRoute, useSiteSection} from '../router';
import {PORTED_TEMPLATES, templatePath} from '../data/portedTemplates';
import TemplateThumbnail from '../TemplateThumbnail.vue';
import {TEMPLATES, TEMPLATE_FILTERS} from '../data/templates';

const activeFilter = ref('All');
const {route} = useRoute();
watch(route, current => {
  if (current.page === 'templates' && current.section != null) activeFilter.value = 'All';
}, {immediate: true});
useSiteSection('templates');

// 官方筛选条顺序（All, Dashboard, Table, Form, Settings, Login, Tools, Content, AI Chat, Gallery, Shell）
const FILTER_ORDER = [
  'All',
  'Dashboard',
  'Table',
  'Form',
  'Settings',
  'Login',
  'Tools',
  'Content',
  'AI Chat',
  'Gallery',
  'Shell',
];
const filters = FILTER_ORDER.filter(
  filter => filter === 'All' || TEMPLATE_FILTERS.includes(filter),
);

const visibleTemplates = computed(() => {
  if (activeFilter.value === 'All') return TEMPLATES;
  return TEMPLATES.filter(
    template => template.category.split(' - ')[0] === activeFilter.value,
  );
});

</script>

<template>
  <div class="s-page">
    <div class="site-container">
      <div class="s-page__head">
        <h1 class="s-page__title">Templates</h1>
        <p class="s-page__subtitle">
          Ready-to-use page templates to kickstart your project.
        </p>
        <div class="s-chips" role="tablist" aria-label="Template categories">
          <button
            v-for="filter in filters"
            :key="filter"
            class="s-chip"
            type="button"
            role="tab"
            :aria-selected="activeFilter === filter ? 'true' : 'false'"
            :data-active="activeFilter === filter ? 'true' : 'false'"
            @click="activeFilter = filter">
            {{ filter }}
          </button>
        </div>
      </div>

      <div class="s-template-grid">
        <article
          v-for="template in visibleTemplates"
          :key="template.id"
          class="s-template-tile s-site-section"
          :id="templateSection(template.id)"
          tabindex="-1">
          <div class="s-template-tile__preview">
            <img
              v-if="PORTED_TEMPLATES[template.id]?.image"
              :src="PORTED_TEMPLATES[template.id]?.image"
              :alt="`${template.displayName} template preview`"
              loading="lazy" />
            <TemplateThumbnail
              v-else-if="PORTED_TEMPLATES[template.id]"
              :component="PORTED_TEMPLATES[template.id]!.component" />
            <div v-else class="s-template-tile__art" aria-hidden="true">
              <i style="width: 42%; height: 10px" />
              <i style="width: 68%; height: 8px" />
              <i style="flex: 1; min-height: 40px" />
              <i style="width: 30%; height: 8px" />
              <span class="s-template-tile__art-name">
                {{ template.category.split(' - ')[0] }}
              </span>
            </div>
          </div>
          <span class="s-template-tile__label">
            <a
              v-if="PORTED_TEMPLATES[template.id]"
              class="s-template-tile__link"
              :href="`#${templatePath(template.id)}`">{{ template.displayName }}</a>
            <span v-else>{{ template.displayName }}</span>
            <span v-if="PORTED_TEMPLATES[template.id]" class="s-template-tile__badge">Vue</span>
          </span>
        </article>
      </div>
    </div>
  </div>
</template>
