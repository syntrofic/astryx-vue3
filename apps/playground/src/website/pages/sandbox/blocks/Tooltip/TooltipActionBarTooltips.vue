<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Button, Center, HStack, Tooltip, useImperativeAlertDialog, useToast} from '@syntrofic/core';

const showToast = useToast();
const confirmation = useImperativeAlertDialog();
const element = confirmation.element;
function confirmDelete() {
  confirmation.show({
    title: 'Delete this item?',
    description: "This demo won't delete anything.",
    actionLabel: 'Delete',
    onAction() {
      confirmation.hide();
      showToast({body: 'Demo: the item would be deleted here'});
    },
  });
}
</script>

<template>
  <Center>
    <HStack :gap="4">
      <Tooltip content="Save your changes" placement="above">
        <Button label="Save" @click="showToast({body: 'Demo: your changes would save here'})" />
      </Tooltip>
      <Tooltip content="Discard changes" placement="above">
        <Button label="Cancel" @click="showToast({body: 'Demo: your changes would be discarded here'})" />
      </Tooltip>
      <Tooltip content="Delete permanently" placement="above">
        <Button label="Delete" variant="destructive" @click="confirmDelete" />
      </Tooltip>
    </HStack>
    <component :is="element" v-if="element" />
  </Center>
</template>
