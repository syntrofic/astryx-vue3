<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Center} from '@syntrofic/core/Center';
import {Skeleton} from '@syntrofic/core/Skeleton';
</script>

<template>
  <Center :width="600" max-width="100%">
    <AspectRatio :ratio="16 / 9">
      <Skeleton width="100%" height="100%" />
    </AspectRatio>
  </Center>
</template>
