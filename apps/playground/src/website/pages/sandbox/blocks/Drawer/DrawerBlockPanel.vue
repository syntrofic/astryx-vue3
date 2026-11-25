<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Drawer, DrawerHeader, Layout, LayoutContent, LayoutFooter} from '@syntrofic/core';

const open = defineModel<boolean>({required: true});
defineProps<{label: string; width?: number | string; side?: 'start' | 'end'; purpose?: 'form'; hasScrim?: boolean}>();
</script>

<template>
  <Drawer :is-open="open" :on-open-change="value => open = value" :label="label" :width="width" :side="side"
    :purpose="purpose" :has-scrim="hasScrim ?? true">
    <Layout>
      <template #header><DrawerHeader :title="label" :on-open-change="value => open = value" /></template>
      <template #content><LayoutContent><slot /></LayoutContent></template>
      <template v-if="$slots.footer" #footer><LayoutFooter><slot name="footer" /></LayoutFooter></template>
    </Layout>
  </Drawer>
</template>
