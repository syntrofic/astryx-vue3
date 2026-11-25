<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {computed} from 'vue';
import {Stack, Text, Timestamp, useIsHydrating} from '@syntrofic/core';

const hydrating = useIsHydrating();
const mountNow = Date.now() / 1000;
const now = computed(() => hydrating.value ? Date.UTC(2026, 0, 1) / 1000 : mountNow);
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Recent — renders as relative
      </Text>
      <Stack direction="horizontal" :gap="4" v-align="center">
        <Timestamp :value="now - 300" format="auto" color="primary" />
        <Timestamp :value="now - 7200" format="auto" color="primary" />
        <Timestamp :value="now - 86400" format="auto" color="primary" />
      </Stack>
    </Stack>
    <Stack direction="vertical" :gap="1">
      <Text type="supporting" color="secondary">
        Older than 7 days — renders as date_time
      </Text>
      <Stack direction="horizontal" :gap="4" v-align="center">
        <Timestamp
          value="2025-01-15T09:30:00Z"
          format="auto"
          color="primary"
        />
        <Timestamp
          value="2024-06-01T14:00:00Z"
          format="auto"
          color="primary"
        />
      </Stack>
    </Stack>
  </Stack>
</template>
