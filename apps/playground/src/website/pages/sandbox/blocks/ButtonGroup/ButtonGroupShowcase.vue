<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {ButtonGroup} from '@syntrofic/core/ButtonGroup';
import {Button} from '@syntrofic/core/Button';
import {IconButton} from '@syntrofic/core/IconButton';
import {Stack} from '@syntrofic/core/Layout';
import {Icon} from '@syntrofic/core/Icon';
import {useToast} from '@syntrofic/core/Toast';
import {CopyTextIcon, CutIcon, PasteIcon, ChevronDownIcon} from '../smallBlockIcons';

const showToast = useToast();
</script>

<template>
  <Stack direction="horizontal" :gap="6" v-align="center">
    <ButtonGroup label="Clipboard actions">
      <Button label="Copy" :on-click="() => showToast({body: 'Demo: the selection would be copied here'})">
        <template #icon>
          <Icon :icon="CopyTextIcon" />
        </template>
      </Button>
      <Button label="Cut" :on-click="() => showToast({body: 'Demo: the selection would be cut here'})">
        <template #icon>
          <Icon :icon="CutIcon" />
        </template>
      </Button>
      <Button label="Paste" :on-click="() => showToast({body: 'Demo: the clipboard would be pasted here'})">
        <template #icon>
          <Icon :icon="PasteIcon" />
        </template>
      </Button>
    </ButtonGroup>
    <ButtonGroup label="Save options">
      <Button label="Save" variant="primary"
        :on-click="() => showToast({body: 'Demo: your changes would be saved here'})" />
      <IconButton label="Save options" variant="primary"
        :on-click="() => showToast({body: 'Demo: more ways to save would open here'})" :icon="null">
        <template #icon>
          <Icon :icon="ChevronDownIcon" />
        </template>
      </IconButton>
    </ButtonGroup>
  </Stack>
</template>
