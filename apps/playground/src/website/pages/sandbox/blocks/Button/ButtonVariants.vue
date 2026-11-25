<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Button} from '@syntrofic/core/Button';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useButtonBlockActions, variants} from './useButtonBlockActions';

const {Confirmation, runVariant} = useButtonBlockActions();
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Default
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <Button v-for="{variant, label} in variants" :key="variant" :label="label" :variant="variant"
          :on-click="() => runVariant(variant)" />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Disabled
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <Button v-for="{variant, label} in variants" :key="variant" :label="label" :variant="variant" is-disabled />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Loading
      </Text>
      <Stack direction="horizontal" :gap="3" v-align="center">
        <Button v-for="{variant, label} in variants" :key="variant" :label="label" :variant="variant" is-loading />
      </Stack>
    </Stack>
    <Confirmation />
  </Stack>
</template>
