<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed, ref} from 'vue';
import {BottomSheet, Button, Dialog, DialogHeader, Heading, HStack, Layout, LayoutContent, LayoutFooter, VStack, useMediaQuery} from '@syntrofic/core';
import DialogAdaptiveForm from './DialogAdaptiveForm.vue';

type Presentation = 'dialog' | 'fullscreen' | 'bottom-sheet';
const props = defineProps<{presentation?: Presentation}>();
const coarse = useMediaQuery('(max-width: 1024px) and (pointer: coarse) and (hover: none)');
const presentation = computed(() => props.presentation ?? (coarse.value ? 'bottom-sheet' : 'dialog'));
const open = ref(false);
const name = ref('Ruby Cheung');
const email = ref('ruby@example.com');
const notes = ref('');
const setOpen = (value: boolean) => { open.value = value; };
</script>

<template>
  <Button label="Edit profile" @click="setOpen(true)" />
  <BottomSheet v-if="presentation === 'bottom-sheet'" v-model:is-open="open" label="Edit profile" purpose="form" height="tall">
    <VStack :gap="4">
      <Heading :level="3">Edit profile</Heading>
      <DialogAdaptiveForm v-model:name="name" v-model:email="email" v-model:notes="notes" />
      <HStack :gap="2" h-align="end" wrap="wrap">
        <Button label="Cancel" variant="secondary" @click="setOpen(false)" />
        <Button label="Save profile" variant="primary" @click="setOpen(false)" />
      </HStack>
    </VStack>
  </BottomSheet>
  <Dialog v-else :is-open="open" :on-open-change="setOpen" purpose="form" :width="480" max-height="75dvh"
    :variant="presentation === 'fullscreen' ? 'fullscreen' : 'standard'">
    <Layout>
      <template #header><DialogHeader title="Edit profile" :on-open-change="setOpen" /></template>
      <template #content>
        <LayoutContent><DialogAdaptiveForm v-model:name="name" v-model:email="email" v-model:notes="notes" /></LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter>
          <HStack :gap="2" h-align="end" wrap="wrap">
            <Button label="Cancel" variant="secondary" @click="setOpen(false)" />
            <Button label="Save profile" variant="primary" @click="setOpen(false)" />
          </HStack>
        </LayoutFooter>
      </template>
    </Layout>
  </Dialog>
</template>
