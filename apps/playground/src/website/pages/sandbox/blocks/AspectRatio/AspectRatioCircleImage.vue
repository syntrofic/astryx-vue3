<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Center} from '@syntrofic/core/Center';
</script>

<template>
  <Center :width="300">
    <AspectRatio :ratio="1" shape="ellipse" fit="cover">
      <img src="/template-assets/light-home-square-1.png" alt="Circular image" />
    </AspectRatio>
  </Center>
</template>
