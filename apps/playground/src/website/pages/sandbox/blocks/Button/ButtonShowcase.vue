<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Button} from '@syntrofic/core/Button';
import {Stack} from '@syntrofic/core/Layout';
import {useButtonBlockActions, variants} from './useButtonBlockActions';

const {Confirmation, runVariant} = useButtonBlockActions();
</script>

<template>
  <Stack direction="horizontal" :gap="3" v-align="center">
    <Button v-for="{variant, label} in variants" :key="variant" :label="label" :variant="variant"
      :on-click="() => runVariant(variant)" />
    <Confirmation />
  </Stack>
</template>
