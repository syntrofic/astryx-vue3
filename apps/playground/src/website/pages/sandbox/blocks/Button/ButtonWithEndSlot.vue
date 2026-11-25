<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Button} from '@syntrofic/core/Button';
import {Badge} from '@syntrofic/core/Badge';
import {Stack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';

const showToast = useToast();
</script>

<template>
  <Stack direction="vertical" :gap="4">
    <Text type="supporting" color="secondary">
      Trailing badges for counts or status
    </Text>
    <Stack direction="horizontal" :gap="3" v-align="center">
      <Button label="Messages" variant="primary"
        :on-click="() => showToast({body: 'Demo: your messages would open here'})">
        <template #end-content>
          <Badge variant="info" :label="3" />
        </template>
      </Button>
      <Button label="Notifications" variant="secondary"
        :on-click="() => showToast({body: 'Demo: your notifications would open here'})">
        <template #end-content>
          <Badge variant="warning" :label="12" />
        </template>
      </Button>
      <Button label="Updates" variant="ghost"
        :on-click="() => showToast({body: 'Demo: the updates would open here'})">
        <template #end-content>
          <Badge variant="neutral" label="New" />
        </template>
      </Button>
    </Stack>
  </Stack>
</template>
