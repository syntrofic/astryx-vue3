<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {h} from 'vue';
import {Dialog, useImperativeDialog} from '@syntrofic/core';
import DialogBlockContent from './DialogBlockContent.vue';

const dialog = useImperativeDialog({purpose: 'form', width: 480});
const element = dialog.element;
const keepOpen = () => {};
function openModal() {
  dialog.show(h(DialogBlockContent, {scene: 'FormDialog', onClose: dialog.hide}));
}
</script>

<template>
  <Dialog is-open is-inline :on-open-change="keepOpen" :width="480" purpose="form">
    <DialogBlockContent scene="FormDialog" @close="openModal" />
  </Dialog>
  <component :is="element" />
</template>
