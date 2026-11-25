<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox v0.7.17 (MIT).
import {computed, ref, watch} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader, VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import catalog from './catalog.generated.json';
import {useSandboxSceneLink} from './sandboxSceneLinks';

const props = defineProps<{route: string}>();
const link = useSandboxSceneLink();
const search = ref('');
const category = ref('All');
const categories = ['All', ...catalog.map(group => group.label)];
const current = computed(() => catalog.find(group => group.slug === props.route));
const isHome = computed(() => props.route === '');
const showGroupTitles = computed(() => isHome.value && category.value === 'All');

watch(() => props.route, () => {
  search.value = '';
  category.value = 'All';
});

const groups = computed(() => {
  const term = search.value.trim() ? search.value.toLowerCase() : '';
  const sections = isHome.value ? catalog : current.value ? [current.value] : [];
  return sections.filter(group => category.value === 'All' || group.label === category.value).map(group => ({
    ...group, pages: group.pages.filter(page => page.name.toLowerCase().includes(term) || page.description.toLowerCase().includes(term)),
  })).filter(group => group.pages.length);
});

function selectCategory(value: string | string[] | null) {
  category.value = typeof value === 'string' ? value : 'All';
}
</script>

<template>
  <Layout>
    <template #header>
      <LayoutHeader has-divider :padding="6">
        <Heading :level="1">{{ isHome ? 'Astryx Sandbox' : current?.label ?? 'Not Found' }}</Heading>
      </LayoutHeader>
    </template>
    <template #content>
      <LayoutContent :padding="6">
        <VStack v-if="isHome || current" :gap="6">
          <VStack :gap="4">
            <TextInput v-model:value="search" label="Search" is-label-hidden placeholder="Search..." size="lg">
              <template #start-icon><Icon icon="search" size="md" /></template>
            </TextInput>
            <ToggleButtonGroup v-if="isHome" :value="category" :on-change="selectCategory" label="Filter by category">
              <ToggleButton v-for="item in categories" :key="item" :value="item" :label="item" size="lg" />
            </ToggleButtonGroup>
          </VStack>
          <div v-if="!groups.length" class="sandbox-directory__empty">
            <Text type="supporting" color="secondary">No results found.</Text>
          </div>
          <template v-for="group in groups" :key="group.slug">
            <Divider v-if="showGroupTitles" />
            <VStack :gap="6">
              <Heading v-if="showGroupTitles" :level="2">{{ group.label }}</Heading>
              <Grid :columns="{minWidth: 320}" :gap="4">
                <a v-for="page in group.pages" :key="page.href" :href="link(page.href)" class="sandbox-directory__link">
                  <Card width="100%" class="sandbox-directory__card">
                    <VStack :gap="1">
                      <Heading :level="3" :max-lines="1">{{ page.name }}</Heading>
                      <Text type="body" size="sm" color="secondary" :max-lines="2">{{ page.description }}</Text>
                    </VStack>
                  </Card>
                </a>
              </Grid>
            </VStack>
          </template>
        </VStack>
        <Text v-else type="body" color="secondary">Category "{{ route }}" doesn't exist.</Text>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.sandbox-directory__empty { padding: var(--spacing-12); text-align: center; }
.sandbox-directory__link { display: flex; color: inherit; text-decoration: none; }
.sandbox-directory__card { cursor: pointer; box-shadow: none; }
.sandbox-directory__card:hover { box-shadow: var(--shadow-med); }
</style>
