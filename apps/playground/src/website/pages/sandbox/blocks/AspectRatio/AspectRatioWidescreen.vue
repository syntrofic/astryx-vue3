<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Center} from '@syntrofic/core/Center';
</script>

<template>
  <Center :width="600" max-width="100%">
    <AspectRatio :ratio="16 / 9" fit="cover">
      <img src="/template-assets/light-scene-horizontal-1.png" alt="16:9 widescreen" />
    </AspectRatio>
  </Center>
</template>
