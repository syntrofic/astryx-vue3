<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref } from 'vue'
import { SAspectRatio, SButton, SCard, SCenter, SDropdown, SGrid, SHeading, SIcon, SInput, SLayout, SLayoutContent, SLayoutHeader,
  SOverflowList, SSeparator, SStack, SText, SToggleButton } from '../src'
import fixtures from './astryx-collection-data.json'

const props = defineProps<{ kind: string }>()
const orders = ['A-Z', 'Z-A', 'Newest'].map(label => ({ id: label, label }))
const categories = ['All', 'Layout', 'Forms', 'Navigation', 'Feedback', 'Data']
const categoryOptions = categories.map(label => ({ id: label, label }))
const category = ref('All')
const search = ref('')
const order = ref('A-Z')
const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return fixtures.library.filter(item => (category.value === 'All' || item.category === category.value) &&
    (!query || item.name.toLowerCase().includes(query) || item.description.toLowerCase().includes(query)))
    .sort((a, b) => order.value === 'Newest' ? Number(b.id) - Number(a.id) : order.value === 'Z-A'
      ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name))
})
const sections = computed(() => category.value === 'All' ? categories.slice(1).map(name =>
  ({ name, items: filtered.value.filter(item => item.category === name) })).filter(section => section.items.length)
  : [{ name: category.value, items: filtered.value }])
</script>

<template>
  <SLayout :content-width="kind === 'product-gallery' ? 1200 : undefined">
    <template v-if="kind === 'library'" #header>
      <SLayoutHeader has-divider :padding="24"><SHeading :level="1">Library</SHeading></SLayoutHeader>
    </template>
    <template #content>
      <SLayoutContent role="main" :padding="24">
        <SStack v-if="kind === 'library'" direction="vertical" :gap="24">
          <SStack direction="vertical" :gap="16">
            <SInput v-model="search" label="Search" hide-label placeholder="Search..." start-icon="search" clearable size="lg" />
            <div class="library-tools">
              <SOverflowList :items="categoryOptions" label="Filter by category" :gap="4" presentation="menu" class="library-categories"
                @select="category = $event.id">
                <template #item="{ item }">
                  <SToggleButton :label="item.label" size="lg" :model-value="item.id === category"
                    @update:model-value="category = $event ? item.id : 'All'" />
                </template>
                <template #indicator="{ count }">+{{ count }}</template>
              </SOverflowList>
              <SDropdown :label="order" :items="orders" @action="order = $event" />
            </div>
          </SStack>
          <SCenter v-if="!filtered.length"><SText type="supporting">No results found.</SText></SCenter>
          <SStack v-for="section in sections.filter(group => group.items.length)" :key="section.name" direction="vertical" :gap="24">
            <SSeparator />
            <SHeading :level="2">{{ section.name }}</SHeading>
            <SGrid :min-column-width="320" :gap="16">
              <SCard v-for="item in section.items" :key="item.id" :padding="0" class="library-card">
                <SAspectRatio :ratio="16 / 9" class="library-image"><img :src="item.imageUrl" :alt="item.name" loading="lazy" /></SAspectRatio>
                <SStack direction="vertical" :gap="4" :padding="16">
                  <SHeading :level="3">{{ item.name }}</SHeading>
                  <SText type="body" size="sm" color="secondary">{{ item.description }}</SText>
                </SStack>
              </SCard>
            </SGrid>
          </SStack>
        </SStack>
        <SStack v-else direction="vertical" :gap="24">
          <SGrid :min-column-width="280" :gap="16" align="start">
            <SHeading :level="1">Make every day a little more delightful, one small detail at a time.</SHeading>
            <SStack direction="vertical" :gap="12" align="start">
              <SText type="body">We believe the smallest details are the ones that matter most. A little color, a thoughtful touch, a moment that catches your eye and makes you pause; that's what turns an ordinary day into something worth remembering.</SText>
              <SButton label="Get started" href="#"><template #end><SIcon name="template:arrow-right" mirror /></template></SButton>
            </SStack>
          </SGrid>
          <SGrid :min-column-width="300" :gap="24">
            <SStack v-for="product in fixtures.products" :key="product.id" direction="vertical" :gap="12">
              <SCard :padding="0" class="library-card">
                <SAspectRatio :ratio="1" class="library-image"><img :src="product.image" :alt="product.name" loading="lazy" /></SAspectRatio>
              </SCard>
              <SStack direction="vertical" :gap="4">
                <SHeading :level="2">{{ product.name }}</SHeading>
                <SText type="body" :max-lines="2" color="secondary">{{ product.description }}</SText>
                <SText type="large" weight="bold">${{ product.price.toFixed(2) }}</SText>
              </SStack>
            </SStack>
          </SGrid>
        </SStack>
      </SLayoutContent>
    </template>
  </SLayout>
</template>

<style scoped>
.library-tools { display: flex; align-items: center; gap: 16px; }
.library-categories { flex: 1; min-width: 0; }
.library-card { overflow: clip; }
.library-image img { display: block; width: 100%; height: 100%; object-fit: cover; }
</style>
