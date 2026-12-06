<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, Card, Drawer, DrawerHeader, Layout, LayoutContent, Switch, Text, VStack, useCollapsible} from '@syntrofic/core';

const filters = useCollapsible({isCollapsible: {defaultIsOpen: false}});
const isLateOnly = ref(false);
const isMineOnly = ref(true);
</script>

<template>
  <Card :width="360" :padding="4">
    <VStack :gap="3">
      <Text type="body" weight="bold">Open orders</Text>
      <!-- triggerProps carries the click, aria-expanded and aria-controls. -->
      <Button label="Filters" variant="secondary" v-bind="filters.triggerProps" />
      <!-- regionProps gives the drawer the id the button points at. -->
      <Drawer v-bind="filters.regionProps" label="Filters" :is-open="filters.isOpen.value"
        :onOpenChange="filters.setIsOpen">
        <Layout>
          <template #header><DrawerHeader title="Filters" :onOpenChange="filters.setIsOpen" /></template>
          <template #content>
            <LayoutContent>
              <VStack :gap="3">
                <Switch label="Only late orders" :value="isLateOnly" :onChange="(v: boolean) => isLateOnly = v" />
                <Switch label="Only my orders" :value="isMineOnly" :onChange="(v: boolean) => isMineOnly = v" />
              </VStack>
            </LayoutContent>
          </template>
        </Layout>
      </Drawer>
    </VStack>
  </Card>
</template>
