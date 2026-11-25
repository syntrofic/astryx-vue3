<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref, useTemplateRef} from 'vue';
import {Button, HStack, Markdown, Outline, ScrollableArea, VStack, useOutlineFromMarkdown} from '@syntrofic/core';

const ARTICLE = `## Before you start

Check that your project builds on the current release. Commit your work, so
that you can compare the result of the upgrade.

## Run the upgrade

Update the packages, then rebuild the project. The upgrade changes no source
files.

### Update the packages

Install the new version of every package at the same time. Mixed versions fail
the build.

### Rebuild the project

Delete the build output first. A stale cache can hide a real error.

## Check the result

Open the pages that you use most, and compare them with the earlier build.
`;

const NEW_SECTION = `
## New section

The button added this heading to the Markdown string.
`;

const markdown = ref(ARTICLE);
const items = useOutlineFromMarkdown(markdown);
const scroller = useTemplateRef<InstanceType<typeof ScrollableArea>>('scroller');
const getArticle = () => scroller.value?.el ?? null;
</script>

<template>
  <HStack :gap="6" v-align="start" width="100%">
    <ScrollableArea ref="scroller" label="Article" :height="320" width="100%">
      <Markdown :children="markdown" />
    </ScrollableArea>
    <VStack :gap="3" h-align="start" :width="220">
      <Outline :items="items" :scroll-container-ref="getArticle" :offset="8" />
      <Button label="Add section" variant="secondary" size="sm" @click="markdown += NEW_SECTION" />
    </VStack>
  </HStack>
</template>
