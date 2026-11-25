<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Avatar} from '@syntrofic/core/Avatar';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const NAMES = [
  {name: 'John Doe', note: 'First + last'},
  {name: 'Alice', note: 'Single name'},
  {name: 'Bob Smith Johnson', note: 'Multi-word'},
  {name: 'Dr. Sarah Connor', note: 'Prefixed'},
];
</script>

<template>
  <Stack direction="horizontal" :gap="6" v-align="center">
    <Stack v-for="{name, note} in NAMES" :key="name" direction="vertical" :gap="2" h-align="center">
      <Avatar :name="name" size="lg" />
      <Text type="supporting" color="secondary">
        {{ note }}
      </Text>
    </Stack>
  </Stack>
</template>
