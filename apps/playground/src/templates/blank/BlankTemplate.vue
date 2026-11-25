<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <Layout>
    <template #content>
      <LayoutContent role="region" aria-label="New page">
        <Text as="h1" type="large">New Page</Text>
      </LayoutContent>
    </template>
  </Layout>
</template>
