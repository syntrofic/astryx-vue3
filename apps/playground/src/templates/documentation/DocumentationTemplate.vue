<script setup lang="ts">
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {HStack, StackItem, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {useMediaQuery} from '../shared/composables';
import {COMPONENT_CATEGORIES} from './catalogData';

const isNarrow = useMediaQuery('(max-width: 640px)', true);
const showToast = useToast();

function openDocs(key: string, name: string) {
  showToast({body: `Demo: the ${name} docs would open here`, uniqueID: `open-${key}`});
}
</script>

<template>
  <Layout height="fill" :content-width="1200">
    <template #content>
      <LayoutContent role="main" :padding="8">
        <VStack :gap="10">
          <Card variant="gray" :padding="isNarrow ? 6 : 10">
            <HStack :gap="8" v-align="center">
              <StackItem size="fill">
                <VStack :gap="4">
                  <Text as="h1" type="display-1">Web overview</Text>
                  <Text type="large" weight="normal" color="secondary">
                    An open-source UI library to help developers quickly build beautiful, accessible products.
                  </Text>
                  <HStack><Button label="Get started" variant="primary" size="lg" href="#" /></HStack>
                </VStack>
              </StackItem>
              <StackItem v-if="!isNarrow" size="fill" />
            </HStack>
          </Card>
          <VStack v-for="category in COMPONENT_CATEGORIES" :key="category.label" :gap="4">
            <Heading :level="2">{{ category.label }}</Heading>
            <Grid :columns="{minWidth: 260}" :gap="2" class="tpl-doc-catalog-grid">
              <ClickableCard v-for="item in category.items" :key="item.key" :label="'Open ' + item.name"
                variant="transparent" :padding="2" @click="openDocs(item.key, item.name)">
                <VStack :gap="3">
                  <Card variant="muted" :padding="0" :min-height="160" class="tpl-doc-catalog-preview" />
                  <VStack :gap="0.5">
                    <Text type="body" weight="bold">{{ item.name }}</Text>
                    <Text type="body" color="secondary" :max-lines="3">{{ item.desc }}</Text>
                  </VStack>
                </VStack>
              </ClickableCard>
            </Grid>
          </VStack>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.tpl-doc-catalog-grid {margin: -8px;}
.tpl-doc-catalog-preview {border-radius: var(--radius-element);}
</style>
