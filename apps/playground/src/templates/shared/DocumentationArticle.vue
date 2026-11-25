<script setup lang="ts">
import {Layout, LayoutContent, LayoutPanel} from '@syntrofic/core/Layout';
import {Outline} from '@syntrofic/core/Outline';
import type {OutlineItem} from '@syntrofic/core/Outline';
import {VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {useMediaQuery} from './composables';

defineProps<{title: string; updated: string; outline: OutlineItem[]}>();
const isMobile = useMediaQuery('(max-width: 768px)', true);
</script>

<template>
  <Layout height="auto" :content-width="960">
    <template #content>
      <LayoutContent role="main" :is-scrollable="false" :padding="8">
        <VStack :gap="8">
          <VStack :gap="2">
            <Text as="h1" type="display-1">{{ title }}</Text>
            <Text type="supporting" color="secondary">{{ updated }}</Text>
            <Outline v-if="isMobile" :items="outline" />
          </VStack>
          <slot />
        </VStack>
      </LayoutContent>
    </template>
    <template v-if="!isMobile" #end>
      <LayoutPanel :is-scrollable="false" role="complementary" label="On this page" class="tpl-doc-article-outline">
        <Outline :items="outline" />
      </LayoutPanel>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-doc-article-outline {position: sticky; top: 24px; align-self: start; padding-block-start: 120px;}
</style>
