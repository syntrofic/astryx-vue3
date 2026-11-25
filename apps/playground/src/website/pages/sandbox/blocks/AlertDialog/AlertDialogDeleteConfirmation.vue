<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {AlertDialog, useImperativeAlertDialog} from '@syntrofic/core';

const alert = useImperativeAlertDialog();
const element = alert.element;
const options = {
  title: 'Delete item?',
  description: 'This action cannot be undone. The item and all its data will be permanently removed.',
  actionLabel: 'Delete',
};
const keepOpen = () => {};
const confirmDelete = () => alert.show({...options, onAction: alert.hide});
</script>

<template>
  <AlertDialog v-bind="options" is-open is-inline :on-open-change="keepOpen" :on-action="confirmDelete" />
  <component :is="element" v-if="element" />
</template>
