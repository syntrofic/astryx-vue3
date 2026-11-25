<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox, © Meta Platforms, Inc. and affiliates (MIT).
import {ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
const name = ref('');
const email = ref('');
const notifications = ref(false);
const updates = ref(false);
</script>
<template>
  <VStack :gap="6" max-width="640px">
    <VStack :gap="2">
      <Heading :level="1">Example Page</Heading>
      <Text type="body" color="secondary">A scaffold showing common Astryx components. Copy this file to create new pages.</Text>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Buttons</Heading>
      <HStack :gap="3" v-align="center" wrap="wrap">
        <Button label="Primary" variant="primary" />
        <Button label="Secondary" variant="secondary" />
        <Button label="Ghost" variant="ghost" />
      </HStack>
      <HStack :gap="3" v-align="center" wrap="wrap">
        <Button label="Small" size="sm" />
        <Button label="Medium" size="md" />
        <Button label="Large" size="lg" />
      </HStack>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Badges</Heading>
      <HStack :gap="3" v-align="center" wrap="wrap">
        <Badge variant="info" label="Info" />
        <Badge variant="success" label="Success" />
        <Badge variant="warning" label="Warning" />
        <Badge variant="error" label="Error" />
      </HStack>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Typography</Heading>
      <Heading :level="3">Heading 3</Heading>
      <Text type="large" weight="bold">Large bold text</Text>
      <Text type="body">Default body text</Text>
      <Text type="supporting" color="secondary">Supporting text in secondary color</Text>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="2">Form Controls</Heading>
      <TextInput label="Name" placeholder="Enter your name" v-model:value="name" />
      <TextInput label="Email" placeholder="you@example.com" v-model:value="email" />
      <CheckboxInput label="Enable notifications" :value="notifications" @update:value="notifications = $event === true" />
      <CheckboxInput label="Subscribe to updates" :value="updates" @update:value="updates = $event === true" />
    </VStack>
  </VStack>
</template>
