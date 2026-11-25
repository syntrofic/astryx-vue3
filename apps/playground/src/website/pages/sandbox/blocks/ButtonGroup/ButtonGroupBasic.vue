<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {ButtonGroup} from '@syntrofic/core/ButtonGroup';
import {Button} from '@syntrofic/core/Button';
import {useToast} from '@syntrofic/core/Toast';

const showToast = useToast();
</script>

<template>
  <ButtonGroup label="Text editing actions">
    <Button label="Copy" :on-click="() => showToast({body: 'Demo: the selection would be copied here'})" />
    <Button label="Cut" :on-click="() => showToast({body: 'Demo: the selection would be cut here'})" />
    <Button label="Paste" :on-click="() => showToast({body: 'Demo: the clipboard would be pasted here'})" />
  </ButtonGroup>
</template>
