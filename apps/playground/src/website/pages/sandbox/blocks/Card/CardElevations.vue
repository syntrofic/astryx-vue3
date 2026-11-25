<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {Grid} from '@syntrofic/core/Grid';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

const levels = [
  {elevation: 'none', caption: 'Flat — sits on the page (default)'},
  {elevation: 'low', caption: 'Low — lifts off slightly'},
  {elevation: 'med', caption: 'Med — clearly raised'},
  {elevation: 'high', caption: 'High — floats well above'},
] as const;
</script>

<template>
  <Grid :columns="2" :gap="4" :width="520" max-width="100%">
    <Card v-for="{elevation, caption} in levels" :key="elevation" :elevation="elevation">
      <VStack :gap="1">
        <Heading :level="4">elevation="{{ elevation }}"</Heading>
        <Text type="supporting" color="secondary">{{ caption }}</Text>
      </VStack>
    </Card>
  </Grid>
</template>
