<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox, © Meta Platforms, Inc. and affiliates (MIT).
import {ref} from 'vue';
import {BottomSheet} from '@syntrofic/core/BottomSheet';
import {Button} from '@syntrofic/core/Button';
import {List, ListItem} from '@syntrofic/core/List';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

const open = ref(false);
const lastTapped = ref('');
</script>
<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="1">
      <Heading :level="1">BottomSheet pull</Heading>
      <Text color="secondary">Open the sheet, then pull down slowly on its rows while they are scrolled to the top.</Text>
    </VStack>
    <Button label="Open sheet" @click="open = true" />
    <VStack :gap="2">
      <Text v-for="row in 40" :key="row" color="secondary">Row {{ row }}</Text>
    </VStack>
    <BottomSheet :is-open="open" :on-open-change="value => open = value" label="Items" height="capped">
      <VStack :gap="2">
        <Text color="secondary" aria-live="polite">{{ lastTapped ? `Tapped ${lastTapped}` : 'Tap a row' }}</Text>
        <List has-dividers>
          <ListItem v-for="row in 40" :key="row" :label="`Item ${row}`" @click="lastTapped = `Item ${row}`" />
        </List>
      </VStack>
    </BottomSheet>
  </VStack>
</template>
