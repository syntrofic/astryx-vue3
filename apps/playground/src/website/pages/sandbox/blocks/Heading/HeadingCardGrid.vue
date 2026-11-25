<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
</script>

<template>
  <Card :width="300">
    <VStack :gap="2">
      <Heading :level="3">Card Title</Heading>
      <Text type="body" :max-lines="2" display="block">This is a card description that might be quite long and needs to be truncated after two lines to keep the card compact and uniform.</Text>
      <Text type="supporting" display="block">Updated 1 hour ago</Text>
    </VStack>
  </Card>
</template>
