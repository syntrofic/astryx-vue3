<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from the Astryx v0.7.17 sandbox theme family (MIT).

import {ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Grid} from '@syntrofic/core/Grid';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {MediaTheme} from '@syntrofic/core/theme';
import {
  sandboxOceanTheme as oceanTheme,
  sandboxOceanCalmTheme as oceanCalmTheme,
  sandboxOceanCalmDeepTheme as oceanCalmDeepTheme,
  sandboxOceanMidnightTheme as oceanMidnightTheme,
} from './themeFamily/sandbox-ocean-family.js';
import './themeFamily/unrelated-before.css';
import './themeFamily/sandbox-ocean-family.css';
import './themeFamily/unrelated-after.css';

const familyMembers = [
  {label: 'Ocean', theme: oceanTheme},
  {label: 'Calm', theme: oceanCalmTheme},
  {label: 'Deep', theme: oceanCalmDeepTheme},
  {label: 'Midnight', theme: oceanMidnightTheme},
] as const;
const activeTheme = ref<string>(oceanTheme.name);
const columns = {minWidth: 280, max: 2, repeat: 'fit'} as const;
const orders = ['before', 'after'] as const;
</script>

<template>
  <Layout :content-width="960" :padding="4">
    <template #content>
      <LayoutContent>
        <VStack as="section" :gap="6">
          <VStack as="header" :gap="2">
            <Heading :level="1">Generated theme family</Heading>
            <Text color="secondary">
              One generated stylesheet and ESM module cover every member.
              Switching changes only the family identity attribute.
            </Text>
          </VStack>

          <SegmentedControl
            label="Active family member"
            layout="fill"
            :value="activeTheme"
            :on-change="value => { activeTheme = value; }"
          >
            <SegmentedControlItem
              v-for="{label, theme} in familyMembers"
              :key="theme.name"
              :label="label"
              :value="theme.name"
            />
          </SegmentedControl>

          <Grid :columns="columns" :gap="4">
            <VStack
              v-for="order in orders"
              :key="order"
              as="section"
              :data-astryx-theme="activeTheme"
              :data-family-order="order"
              :gap="3"
              :padding="4"
              class="family-specimen"
            >
              <Heading :level="2">Unrelated theme CSS loaded {{ order }} the family</Heading>
              <Text>
                This prose and the controls below come from the same generated family
                stylesheet in either order.
              </Text>
              <HStack :gap="2" wrap="wrap">
                <Button label="Family primary" variant="primary" />
                <Button label="Disabled state" is-disabled />
              </HStack>
              <VStack :padding="3" class="family-media-surface">
                <MediaTheme mode="dark">
                  <Button label="On dark media" variant="secondary" />
                </MediaTheme>
              </VStack>
            </VStack>
          </Grid>

          <Grid :columns="columns" :gap="4">
            <VStack as="section" :data-astryx-theme="oceanTheme.name" :gap="3" :padding="4" class="family-specimen">
              <Heading :level="2">Base with nested descendants</Heading>
              <Text>Ocean owns the outer scope and the inherited adaptation.</Text>
              <Button label="Base identity" variant="primary" />
              <VStack as="section" :data-astryx-theme="oceanCalmTheme.name" :gap="3" :padding="3" class="family-nested-specimen">
                <Heading :level="3">Calm child</Heading>
                <Text>The child overrides the accent and local border-width token.</Text>
                <Button label="Child identity" variant="primary" />
                <VStack as="section" :data-astryx-theme="oceanCalmDeepTheme.name" :gap="2" :padding="3" class="family-nested-specimen">
                  <Heading :level="4">Deep zero-delta descendant</Heading>
                  <Text>Selectable identity; inherited pixels remain unchanged.</Text>
                  <Button label="Zero-delta identity" variant="primary" />
                </VStack>
              </VStack>
            </VStack>

            <VStack as="section" :data-astryx-theme="oceanMidnightTheme.name" :gap="3" :padding="4" class="family-specimen">
              <Heading :level="2">Midnight sibling</Heading>
              <Text>This branch keeps its own accent without leaking into the nested Calm branch.</Text>
              <Button label="Sibling identity" variant="primary" />
            </VStack>
          </Grid>
        </VStack>
      </LayoutContent>
    </template>
  </Layout>
</template>

<style scoped>
.family-specimen {
  background-color: var(--color-background-surface);
  border-radius: var(--radius-container);
  color: var(--color-text-primary);
}
.family-nested-specimen {
  background-color: var(--color-background-surface);
  border-radius: var(--radius-element);
}
.family-media-surface {
  background-color: var(--color-background-inverted);
  border-radius: var(--radius-element);
}
</style>
