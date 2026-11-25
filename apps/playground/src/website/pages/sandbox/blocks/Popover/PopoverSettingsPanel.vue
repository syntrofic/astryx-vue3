<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Button, Divider, Heading, Popover, Switch, VStack} from '@syntrofic/core';

const notifications = ref(true);
const darkMode = ref(false);
const sounds = ref(true);
</script>

<template>
  <Popover placement="below" label="Settings" :width="280">
    <Button label="Settings" />
    <template #content>
      <VStack :gap="3">
        <Heading :level="4">Settings</Heading>
        <Divider />
        <Switch v-model:value="notifications" label="Notifications" description="Receive push notifications" />
        <Switch v-model:value="darkMode" label="Dark mode" description="Use dark color theme" />
        <Switch v-model:value="sounds" label="Sounds" description="Play sounds for actions" />
      </VStack>
    </template>
  </Popover>
</template>
