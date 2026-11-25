<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Center} from '@syntrofic/core/Center';
import {Grid} from '@syntrofic/core/Grid';

const images = [
  {id: 1, alt: 'Mountain landscape'}, {id: 2, alt: 'Ocean sunset'}, {id: 3, alt: 'Forest trail'},
  {id: 4, alt: 'City skyline'}, {id: 5, alt: 'Desert dunes'}, {id: 6, alt: 'Snowy peaks'},
];
</script>

<template>
  <Center :width="600" max-width="100%">
    <Grid :columns="3" :gap="4" width="100%">
      <AspectRatio v-for="{id, alt} in images" :key="id" :ratio="4 / 3" fit="cover">
        <img src="/template-assets/illustrative-horizontal-1.png" :alt="alt" style="border-radius: var(--radius-element)" />
      </AspectRatio>
    </Grid>
  </Center>
</template>
