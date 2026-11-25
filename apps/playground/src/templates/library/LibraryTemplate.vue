<script setup lang="ts">
import {computed, ref} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Center} from '@syntrofic/core/Center';
import {Divider} from '@syntrofic/core/Divider';
import {DropdownMenu} from '@syntrofic/core/DropdownMenu';
import {Grid} from '@syntrofic/core/Grid';
import {Icon} from '@syntrofic/core/Icon';
import {Layout, LayoutContent, LayoutHeader} from '@syntrofic/core/Layout';
import {OverflowList} from '@syntrofic/core/OverflowList';
import {Section} from '@syntrofic/core/Section';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {CATEGORIES, ITEMS} from './data';

const activeCategory = ref('All');
const search = ref('');
const sortOrder = ref('A-Z');
const sortItems = ['A-Z', 'Z-A', 'Newest'].map(label => ({
  label, onClick: () => { sortOrder.value = label; },
}));

const filtered = computed(() => {
  const query = search.value.toLowerCase();
  return ITEMS
    .filter(item => activeCategory.value === 'All' || item.category === activeCategory.value)
    .filter(item => !query.trim() || item.name.toLowerCase().includes(query) || item.description.toLowerCase().includes(query))
    .sort((a, b) => sortOrder.value === 'Newest' ? Number(b.id) - Number(a.id)
      : (sortOrder.value === 'Z-A' ? -1 : 1) * a.name.localeCompare(b.name));
});
const sections = computed(() => {
  const categories = activeCategory.value === 'All' ? CATEGORIES.slice(1) : [activeCategory.value];
  return categories.map(category => ({
    category, items: filtered.value.filter(item => item.category === category),
  })).filter(section => section.items.length > 0);
});
function selectCategory(value: string | string[] | null) {
  activeCategory.value = typeof value === 'string' ? value : 'All';
}
function overflowItems(items: {index: number}[]) {
  return items.map(({index}) => {
    const label = CATEGORIES[index];
    return {label, onClick: () => selectCategory(label)};
  });
}
</script>

<template>
  <Layout>
    <template #header><LayoutHeader has-divider :padding="6"><Heading :level="1">Library</Heading></LayoutHeader></template>
    <template #content>
      <LayoutContent role="main" :padding="6">
        <VStack :gap="6">
          <VStack :gap="4">
            <TextInput v-model:value="search" label="Search" is-label-hidden placeholder="Search..." size="lg">
              <template #start-icon><Icon icon="search" /></template>
            </TextInput>
            <HStack v-align="center" :gap="4">
              <StackItem size="fill" class="tpl-library-filter">
                <VStack>
                  <ToggleButtonGroup label="Filter by category" :value="activeCategory" @update:value="selectCategory">
                    <OverflowList :gap="1" behavior="observeParent">
                      <ToggleButton v-for="category in CATEGORIES" :key="category" :label="category" :value="category" size="lg" />
                      <template #overflow="{items}">
                        <DropdownMenu :button="{label: '+' + items.length, variant: 'ghost', size: 'lg'}" :items="overflowItems(items)" />
                      </template>
                    </OverflowList>
                  </ToggleButtonGroup>
                </VStack>
              </StackItem>
              <DropdownMenu :button="{label: sortOrder, size: 'lg'}" :items="sortItems" />
            </HStack>
          </VStack>
          <Center v-if="!sections.length"><Text type="supporting" color="secondary">No results found.</Text></Center>
          <VStack v-else :gap="6">
            <template v-for="section in sections" :key="section.category">
              <Divider />
              <VStack :gap="6">
                <Heading :level="2">{{ section.category }}</Heading>
                <Grid :columns="{minWidth: 320, max: 6}" :gap="4">
                  <Card v-for="item in section.items" :key="item.id" :padding="0">
                    <div class="tpl-library-thumbnail">
                      <img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name" />
                    </div>
                    <Section variant="transparent" :padding="4">
                      <VStack :gap="1">
                        <Heading :level="3">{{ item.name }}</Heading>
                        <Text type="body" size="sm" color="secondary">{{ item.description }}</Text>
                      </VStack>
                    </Section>
                  </Card>
                </Grid>
              </VStack>
            </template>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-library-filter {min-width: 0;}
.tpl-library-thumbnail {position: relative; aspect-ratio: 16 / 9; overflow: clip; flex-shrink: 0;}
.tpl-library-thumbnail img {position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;}
</style>
