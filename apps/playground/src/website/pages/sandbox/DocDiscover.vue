<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {computed, ref} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {CATEGORIES, CATEGORY_BADGE_VARIANT, ITEMS} from './docDiscoverData';
import DocImagePlaceholder from './DocImagePlaceholder.vue';
import DocTopNav from './DocTopNav.vue';

const category = ref('All');
const search = ref('');
const filtered = computed(() => {
  const term = search.value.toLowerCase();
  return ITEMS.filter(item => (category.value === 'All' || item.category === category.value) &&
    [item.name, item.description, ...item.tags].some(value => value.toLowerCase().includes(term)));
});
</script>

<template>
  <div class="doc-discover">
    <DocTopNav current="discover" />
    <main class="doc-discover__main">
      <div class="doc-discover__heading">
        <VStack :gap="1">
          <Heading :level="1">Discover</Heading>
          <Text type="body" color="secondary">Find components, patterns, templates, and tools for your next project.</Text>
        </VStack>
        <div class="doc-discover__search">
          <TextInput v-model:value="search" label="Search" is-label-hidden placeholder="Search..." has-clear />
        </div>
      </div>
      <div class="doc-discover__filter">
        <SegmentedControl :value="category" :on-change="value => category = value" label="Filter by category">
          <SegmentedControlItem v-for="item in CATEGORIES" :key="item" :value="item" :label="item" />
        </SegmentedControl>
      </div>
      <div class="doc-discover__total">
        <Text type="supporting" color="secondary">{{ filtered.length }} {{ filtered.length === 1 ? 'result' : 'results' }}</Text>
      </div>
      <div v-if="!filtered.length" class="doc-discover__empty">
        <EmptyState title="No results found" description="Try adjusting your search or filters." />
      </div>
      <div v-else class="doc-discover__grid">
        <Card v-for="item in filtered" :key="item.name" :padding="0">
          <VStack :gap="0">
            <div class="doc-discover__image"><DocImagePlaceholder /></div>
            <div class="doc-discover__card-body">
              <VStack :gap="3">
                <HStack :gap="2" v-align="center">
                  <Text type="body" weight="bold">{{ item.name }}</Text>
                  <Badge :label="item.category" :variant="CATEGORY_BADGE_VARIANT[item.category] ?? 'neutral'" />
                </HStack>
                <Text type="supporting" color="secondary">{{ item.description }}</Text>
                <div class="doc-discover__tags">
                  <Badge v-for="tag in item.tags" :key="tag" :label="tag" variant="neutral" />
                </div>
                <Divider />
                <HStack :gap="2" v-align="center" h-align="between">
                  <HStack :gap="2" v-align="center">
                    <Avatar :name="item.author" size="sm" />
                    <Text type="supporting" color="secondary">{{ item.author }}</Text>
                  </HStack>
                  <Text type="supporting" color="secondary">{{ item.downloads }} installs</Text>
                </HStack>
              </VStack>
            </div>
          </VStack>
        </Card>
      </div>
    </main>
  </div>
</template>

<style scoped>
.doc-discover { min-height: 100vh; background: #fff; }
.doc-discover__main { max-width: 1280px; margin-inline: auto; padding-inline: 32px; }
.doc-discover__heading { display: flex; justify-content: space-between; align-items: center; gap: 32px; padding-block: 40px 24px; }
.doc-discover__search { flex-shrink: 0; width: 320px; }
.doc-discover__filter { padding-bottom: 24px; }
.doc-discover__total { padding-bottom: 16px; }
.doc-discover__empty { padding-block: 40px 80px; }
.doc-discover__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding-bottom: 64px; }
.doc-discover__image { display: flex; align-items: center; justify-content: center; height: 160px; background: #f5f5f5; }
.doc-discover__card-body { padding: 16px; }
.doc-discover__tags { display: flex; flex-wrap: wrap; gap: 6px; }
</style>
