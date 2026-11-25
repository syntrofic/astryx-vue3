<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';
import {PORTED_TEMPLATES} from '../../data/portedTemplates';
import {TEMPLATES} from '../../data/templates';
import catalog from './catalog.generated.json';
import DocImagePlaceholder from './DocImagePlaceholder.vue';
import DocTopNav from './DocTopNav.vue';
import {useSandboxSceneLink} from './sandboxSceneLinks';

const link = useSandboxSceneLink();
const search = ref('');
const groups = catalog.map(group => group.pages.map(page => ({name: page.name, path: page.href, category: group.label})));
const templates = TEMPLATES.filter(template => PORTED_TEMPLATES[template.id]).map(template => ({
  name: template.displayName, path: `/templates/${template.id}`, category: 'Templates',
}));
const pages = [...(groups[0] ?? []), ...templates, ...groups.slice(1).flat()];
const areas = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
const gridItems = computed(() => {
  const term = search.value.toLowerCase();
  return pages.filter(page => page.name.toLowerCase().includes(term) || page.category.toLowerCase().includes(term)).slice(0, 8);
});
</script>

<template>
  <div class="doc-home">
    <DocTopNav current="home" />
    <main class="doc-home__body">
      <div class="doc-home__hero">
        <div class="doc-home__intro">
          <Heading :level="1">Endless templates for your ideas</Heading>
          <Text type="large" color="secondary">Explore production-ready templates, patterns, and components built with Astryx.</Text>
        </div>
        <div class="doc-home__actions">
          <Button label="Get started" variant="secondary" size="lg" />
          <Button label="Browse all" variant="ghost" size="lg" />
        </div>
        <div class="doc-home__search">
          <TextArea v-model:value="search" label="Search" is-label-hidden placeholder="See endless designs for..." :rows="2" />
        </div>
      </div>
      <div class="doc-home__gallery">
        <div class="doc-home__grid">
          <a v-for="(page, index) in gridItems" :key="page.path" :href="link(page.path)"
            :style="{gridArea: areas[index]}">
            <Card width="100%">
              <div class="doc-home__tile">
                <div class="doc-home__image"><DocImagePlaceholder /></div>
                <div class="doc-home__name"><Text type="supporting" color="secondary">{{ page.name }}</Text></div>
              </div>
            </Card>
          </a>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.doc-home { display: flex; flex-direction: column; height: 100vh; overflow: hidden; background: #fff; }
.doc-home__body { display: flex; flex: 1; min-height: 0; }
.doc-home__hero { display: flex; flex: 0 0 380px; flex-direction: column; padding: 48px 32px 32px; }
.doc-home__intro { display: flex; flex-direction: column; gap: 20px; }
.doc-home__actions { display: flex; gap: 10px; margin-top: 28px; }
.doc-home__search { max-width: 360px; margin-top: auto; }
.doc-home__gallery { flex: 1; min-width: 0; overflow: hidden; padding: 16px 16px 16px 0; }
.doc-home__grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-template-areas: "a a b b b" "c c c d d" "e f f g g" "h h i i i";
  grid-template-rows: 280px 320px 260px 300px;
  height: 100%;
  gap: 12px;
}
.doc-home__grid a { display: flex; text-decoration: none; }
.doc-home__tile { display: flex; flex-direction: column; height: 100%; }
.doc-home__image { display: flex; flex: 1; align-items: center; justify-content: center; border-radius: 8px; background: #f5f5f5; }
.doc-home__name { padding-top: 10px; }
</style>
