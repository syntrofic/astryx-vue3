<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {Grid} from '@syntrofic/core/Grid';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {Text} from '@syntrofic/core/Text';

const plans = [{id: 'starter', name: 'Starter'}, {id: 'pro', name: 'Pro'}];
const selected = ref('pro');
</script>

<template>
  <Grid :columns="2" :gap="3" :width="420" max-width="100%">
    <SelectableCard v-for="plan in plans" :key="plan.id" :label="plan.name"
      :is-selected="selected === plan.id" elevation="low" @change="selected = plan.id">
      <Text type="body" weight="bold">{{ plan.name }}</Text>
      <Text type="supporting" color="secondary">The resting shadow stays put — the selection ring layers on top.</Text>
    </SelectableCard>
  </Grid>
</template>
