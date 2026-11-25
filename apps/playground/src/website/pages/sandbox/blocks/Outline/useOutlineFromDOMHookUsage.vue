<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref, useTemplateRef} from 'vue';
import {Button, Heading, HStack, Outline, ScrollableArea, Text, VStack, useOutlineFromDOM} from '@syntrofic/core';

const sections = [
  {id: 'before-you-start', title: 'Before you start'},
  {id: 'run-the-upgrade', title: 'Run the upgrade'},
  {id: 'check-the-result', title: 'Check the result'},
];
const scroller = useTemplateRef<InstanceType<typeof ScrollableArea>>('scroller');
const article = computed(() => scroller.value?.el ?? null);
const getArticle = () => article.value;
const items = useOutlineFromDOM(article);
const extra = ref(0);
</script>

<template>
  <HStack :gap="6" v-align="start" width="100%">
    <ScrollableArea ref="scroller" label="Article" :height="320" width="100%">
      <VStack :gap="4" h-align="start">
        <VStack v-for="section in sections" :key="section.id" :gap="1" h-align="start">
          <Heading :level="2" :id="section.id">{{ section.title }}</Heading>
          <Text type="body">The outline reads this heading from the article.</Text>
        </VStack>
        <VStack v-for="number in extra" :key="number" :gap="1" h-align="start">
          <Heading :level="2" :id="`new-section-${number}`">New section</Heading>
          <Text type="body">The button added this heading.</Text>
        </VStack>
      </VStack>
    </ScrollableArea>
    <VStack :gap="3" h-align="start" :width="220">
      <Outline :items="items" :scroll-container-ref="getArticle" :offset="8" />
      <Button label="Add section" variant="secondary" size="sm" @click="extra++" />
    </VStack>
  </HStack>
</template>
