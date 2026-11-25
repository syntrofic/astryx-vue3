<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, Card, Dialog, DialogHeader, HStack, Layout, LayoutContent, LayoutFooter, Text, VStack} from '@syntrofic/core';
import {SECTIONS} from './dialogBlockSections';

const open = ref(false);
const setOpen = (value: boolean) => { open.value = value; };
</script>

<template>
  <Card>
    <VStack :gap="3">
      <VStack :gap="1">
        <Text type="body" weight="bold">Help &amp; Documentation</Text>
        <Text type="supporting" color="secondary">5 articles · Last updated Apr 2026</Text>
      </VStack>
      <Button label="Open documentation" variant="secondary" @click="setOpen(true)" />
    </VStack>
    <Dialog :is-open="open" :on-open-change="setOpen" variant="fullscreen">
      <Layout>
        <template #header>
          <DialogHeader title="Documentation" subtitle="Everything you need to get started" :on-open-change="setOpen" />
        </template>
        <template #content>
          <LayoutContent>
            <VStack :gap="4">
              <VStack v-for="{title, body} in SECTIONS" :key="title" :gap="1">
                <Text type="body" weight="bold">{{ title }}</Text>
                <Text type="body">{{ body }}</Text>
              </VStack>
            </VStack>
          </LayoutContent>
        </template>
        <template #footer>
          <LayoutFooter>
            <HStack h-align="end"><Button label="Close" variant="primary" @click="setOpen(false)" /></HStack>
          </LayoutFooter>
        </template>
      </Layout>
    </Dialog>
  </Card>
</template>
