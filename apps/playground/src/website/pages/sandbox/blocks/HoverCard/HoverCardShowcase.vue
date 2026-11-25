<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Avatar, Button, Heading, HoverCard, Stack, Text} from '@syntrofic/core';
</script>

<template>
  <HoverCard placement="above">
    <Button label="@janedoe" variant="ghost" />
    <template #content>
      <Stack direction="vertical" :gap="2" style="width: 240px">
        <Stack direction="horizontal" :gap="2" v-align="center">
          <Avatar name="Jane Doe" size="lg" />
          <Stack direction="vertical" :gap="0">
            <Heading :level="5">Jane Doe</Heading>
            <Text type="supporting" color="secondary">Software Engineer</Text>
          </Stack>
        </Stack>
        <Text type="body" color="secondary">Building great products with great people.</Text>
      </Stack>
    </template>
  </HoverCard>
</template>
