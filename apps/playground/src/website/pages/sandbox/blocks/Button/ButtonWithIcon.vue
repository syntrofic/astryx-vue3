<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';
import {useImperativeAlertDialog} from '@syntrofic/core/AlertDialog';
import {DownloadIcon, ComposeIcon, DeleteIcon} from '../../../../../templates/shared/templateIcons';
import {AddIcon} from '../smallBlockIcons';

const showToast = useToast();
const confirm = useImperativeAlertDialog();
const Confirmation = () => confirm.element.value;
function deleteItem() {
  confirm.show({
    title: 'Delete this item?',
    description: "This demo won't delete anything.",
    actionLabel: 'Delete',
    onAction: () => {
      confirm.hide();
      showToast({body: 'Demo: the item would be deleted here'});
    },
  });
}
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Text type="supporting" color="secondary">
      Icons reinforce the action
    </Text>
    <Stack direction="horizontal" :gap="3" v-align="center">
      <Button label="New item" variant="primary"
        :on-click="() => showToast({body: 'Demo: a new item would be created here'})">
        <template #icon>
          <Icon :icon="AddIcon" />
        </template>
      </Button>
      <Button label="Edit" variant="secondary"
        :on-click="() => showToast({body: 'Demo: the item would open for editing here'})">
        <template #icon>
          <Icon :icon="ComposeIcon" />
        </template>
      </Button>
      <Button label="Download" variant="ghost"
        :on-click="() => showToast({body: 'Demo: the file would download here'})">
        <template #icon>
          <Icon :icon="DownloadIcon" />
        </template>
      </Button>
      <Button label="Delete" variant="destructive" :on-click="deleteItem">
        <template #icon>
          <Icon :icon="DeleteIcon" />
        </template>
      </Button>
    </Stack>
    <Confirmation />
  </Stack>
</template>
