<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {Button, DialogHeader, HStack, Layout, LayoutContent, LayoutFooter, Text, TextArea, TextInput, VStack} from '@syntrofic/core';
import {TERMS} from './dialogBlockTerms';

const props = defineProps<{scene: 'ConfirmationDialog' | 'FormDialog' | 'ScrollingContent' | 'WithSubtitle'}>();
const emit = defineEmits<{close: []}>();
const name = ref('Ruby Cheung');
const bio = ref('Design systems engineer');
const specs = {
  ConfirmationDialog: {title: 'Delete project?', subtitle: undefined, cancel: 'Cancel', action: 'Delete', variant: 'destructive'},
  FormDialog: {title: 'Edit profile', subtitle: 'Update your display name and bio', cancel: 'Cancel', action: 'Save', variant: 'primary'},
  ScrollingContent: {title: 'Terms and Conditions', subtitle: undefined, cancel: 'Decline', action: 'Accept', variant: 'primary'},
  WithSubtitle: {title: 'Transfer project ownership', subtitle: 'This action requires confirmation from the new owner', cancel: 'Cancel', action: 'Transfer', variant: 'primary'},
} as const;
const spec = computed(() => specs[props.scene]);
const close = () => emit('close');
</script>

<template>
  <Layout>
    <template #header>
      <DialogHeader :title="spec.title" :subtitle="spec.subtitle" :on-open-change="scene === 'WithSubtitle' ? undefined : close" />
    </template>
    <template #content>
      <LayoutContent>
        <Text v-if="scene === 'ConfirmationDialog'" type="body">This will permanently delete "Marketing Dashboard" and all of its data. This action cannot be undone.</Text>
        <VStack v-else-if="scene === 'FormDialog'" :gap="4">
          <TextInput v-model:value="name" label="Display name" placeholder="Enter your name" />
          <TextArea v-model:value="bio" label="Bio" placeholder="Tell us about yourself" />
        </VStack>
        <VStack v-else-if="scene === 'ScrollingContent'" :gap="3">
          <Text v-for="(term, index) in TERMS" :key="term" type="body">{{ index + 1 }}. {{ term }}</Text>
        </VStack>
        <Text v-else type="body">You are about to transfer "Marketing Dashboard" to Sarah Chen. Once accepted, you will lose admin access.</Text>
      </LayoutContent>
    </template>
    <template #footer>
      <LayoutFooter>
        <HStack :gap="2" h-align="end">
          <Button :label="spec.cancel" variant="secondary" @click="close" />
          <Button :label="spec.action" :variant="spec.variant" @click="close" />
        </HStack>
      </LayoutFooter>
    </template>
  </Layout>
</template>
