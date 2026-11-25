<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Avatar, Button, Heading, HoverCard, HStack, Icon, Text, VStack} from '@syntrofic/core';
import CalendarBlockIcon from './CalendarBlockIcon.vue';
</script>

<template>
  <HoverCard placement="below">
    <Button label="@janedoe" variant="ghost" />
    <template #content>
      <HStack :gap="3" v-align="start" style="max-width: 280px">
        <Avatar name="Jane Doe" :size="48" style="flex-shrink: 0" />
        <VStack :gap="1">
          <Heading :level="3">@janedoe</Heading>
          <Text type="body" color="secondary">Crafting accessible, scalable design systems for modern teams.</Text>
          <HStack :gap="1" v-align="center">
            <Icon :icon="CalendarBlockIcon" size="xsm" color="secondary" />
            <Text type="supporting" color="secondary">March 2024</Text>
          </HStack>
        </VStack>
      </HStack>
    </template>
  </HoverCard>
</template>
