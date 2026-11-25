<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {h} from 'vue';
import {Dialog, useImperativeDialog} from '@syntrofic/core';
import DialogBlockContent from './DialogBlockContent.vue';

const dialog = useImperativeDialog({maxHeight: '50dvh'});
const element = dialog.element;
const keepOpen = () => {};
function openModal() {
  dialog.show(h(DialogBlockContent, {scene: 'ScrollingContent', onClose: dialog.hide}));
}
</script>

<template>
  <Dialog is-open is-inline :on-open-change="keepOpen" :max-height="360">
    <DialogBlockContent scene="ScrollingContent" @close="openModal" />
  </Dialog>
  <component :is="element" />
</template>
