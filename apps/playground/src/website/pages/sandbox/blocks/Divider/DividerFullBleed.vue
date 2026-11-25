<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Divider} from '@syntrofic/core/Divider';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {VStack, HStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <Section variant="transparent" width="100%">
    <Card :width="400" max-width="100%">
      <VStack :gap="3">
        <Text type="label">
          Order Summary
        </Text>
        <HStack h-align="between">
          <Text type="body">
            3 items
          </Text>
          <Text type="body">
            $127.00
          </Text>
        </HStack>
        <Divider is-full-bleed />
        <HStack h-align="between">
          <Text type="body">
            Shipping
          </Text>
          <Text type="body">
            $7.99
          </Text>
        </HStack>
        <HStack h-align="between">
          <Text type="body">
            Tax
          </Text>
          <Text type="body">
            $10.16
          </Text>
        </HStack>
        <Divider is-full-bleed />
        <HStack h-align="between">
          <Text type="label">
            Total
          </Text>
          <Text type="label">
            $145.15
          </Text>
        </HStack>
      </VStack>
    </Card>
  </Section>
</template>
