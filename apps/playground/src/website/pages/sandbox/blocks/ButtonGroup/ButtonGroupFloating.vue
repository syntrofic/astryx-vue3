<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {ButtonGroup} from '@syntrofic/core/ButtonGroup';
import {Button} from '@syntrofic/core/Button';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';

const showToast = useToast();
</script>

<template>
  <Stack direction="vertical" :gap="3" h-align="start">
    <Text type="supporting" color="secondary">
      The whole group shares one raised surface — a floating action bar
    </Text>
    <ButtonGroup label="Zoom controls" elevation="med">
      <Button label="Zoom out" :on-click="() => showToast({body: 'Demo: the view would zoom out here'})" />
      <Button label="Reset" :on-click="() => showToast({body: 'Demo: the zoom would reset here'})" />
      <Button label="Zoom in" :on-click="() => showToast({body: 'Demo: the view would zoom in here'})" />
    </ButtonGroup>
  </Stack>
</template>
