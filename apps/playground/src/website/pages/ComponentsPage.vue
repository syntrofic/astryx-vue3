<script setup lang="ts">
/**
 * 官网 Components 页：复刻官方「Browse the library」布局
 * —— 左侧组件索引（sticky）+ 右侧按分类分组的 live preview 卡片网格。
 *
 * 组件清单来自 docs/specs/components（官方 174 个公开名、11 个分类，
 * 分类顺序与官方站点一致）；预览用已移植组件实时渲染。
 */
import {COMPONENTS, COMPONENT_COUNT} from '../data/components';
import ComponentPreview from '../ComponentPreview.vue';
import {Button} from '@syntrofic/core/Button';
import {componentSection, useSiteSection} from '../router';

useSiteSection('components');

const openExternal = (url: string) => {
  window.open(url, '_blank', 'noopener');
};

const scrollToCategory = (category: string) => {
  const el = document.getElementById(`category-${category.replace(/\s+/g, '-').toLowerCase()}`);
  el?.scrollIntoView({behavior: 'smooth', block: 'start'});
};
</script>

<template>
  <div class="s-page">
    <div class="site-container">
      <div class="s-page__head">
        <h1 class="s-page__title">Browse the library</h1>
        <p class="s-page__subtitle">
          Every component, from layout primitives to AI surfaces.
        </p>
        <div class="s-discover__actions">
          <Button
            label="Fix a typo"
            variant="primary"
            size="lg"
            :xstyle="{height: '36px', borderRadius: '9999px', paddingInline: '24px'}"
            @click="openExternal('https://github.com/meta/astryx')" />
          <Button
            label="View Figma"
            variant="secondary"
            size="lg"
            :xstyle="{height: '36px', borderRadius: '9999px', paddingInline: '24px'}" />
        </div>
      </div>

      <div class="s-components-layout">
        <aside class="s-components-sidebar" aria-label="Components">
          <span class="s-components-sidebar__head">
            Overview · {{ COMPONENT_COUNT }} components
          </span>
          <button
            v-for="group in COMPONENTS"
            :key="group.category"
            class="s-components-sidebar__link"
            type="button"
            @click="scrollToCategory(group.category)">
            <span class="s-components-sidebar__icon" aria-hidden="true">◆</span>
            {{ group.category }}
            <span class="s-components-sidebar__count">{{ group.components.length }}</span>
          </button>
        </aside>

        <div class="s-components-main">
          <section
            v-for="group in COMPONENTS"
            :id="`category-${group.category.replace(/\s+/g, '-').toLowerCase()}`"
            :key="group.category"
            class="s-component-group">
            <h2 class="s-component-group__title">{{ group.category }}</h2>
            <div class="s-component-grid">
              <div
                v-for="component in group.components"
                :key="component.name"
                class="s-component-tile s-site-section"
                :id="componentSection(component.name)"
                tabindex="-1">
                <div class="s-component-tile__preview">
                  <ComponentPreview :name="component.name" />
                </div>
                <span class="s-component-tile__name">{{ component.displayName }}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>
