<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {AddIcon} from '../smallBlockIcons';
import {useButtonBlockActions, variants} from './useButtonBlockActions';

const {Confirmation, runVariant} = useButtonBlockActions();
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Text type="supporting" color="secondary">
      Floating action buttons — raised above content with `elevation=&quot;med&quot;`
    </Text>
    <Stack direction="horizontal" :gap="3" v-align="center">
      <Button v-for="{variant, label} in variants" :key="variant" :label="label" :variant="variant" elevation="med"
        :on-click="() => runVariant(variant)">
        <template #icon>
          <Icon :icon="AddIcon" />
        </template>
      </Button>
    </Stack>
    <Confirmation />
  </Stack>
</template>
