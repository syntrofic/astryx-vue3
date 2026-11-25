<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {h} from 'vue';
import {Dialog, useImperativeDialog} from '@syntrofic/core';
import DialogBlockContent from './DialogBlockContent.vue';

const dialog = useImperativeDialog({width: 400, purpose: 'form'});
const element = dialog.element;
const keepOpen = () => {};
function openModal() {
  dialog.show(h(DialogBlockContent, {scene: 'ConfirmationDialog', onClose: dialog.hide}));
}
</script>

<template>
  <Dialog is-open is-inline :on-open-change="keepOpen" :width="400" purpose="form">
    <DialogBlockContent scene="ConfirmationDialog" @close="openModal" />
  </Dialog>
  <component :is="element" />
</template>
