<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import type {CSSProperties} from 'vue';
import {Divider} from '@syntrofic/core/Divider';
import {Card} from '@syntrofic/core/Card';
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack, StackItem} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';

const dividerFill: CSSProperties = {
  alignSelf: 'stretch',
  height: 'auto',
};
</script>

<template>
  <Section variant="transparent" width="100%">
    <Card>
      <HStack :gap="4" align="stretch">
        <StackItem size="fill">
          <VStack :gap="1">
            <Text type="label">
              Revenue
            </Text>
            <Text type="label">
              $24,500
            </Text>
            <Text type="supporting" color="secondary">
              +12% vs last month
            </Text>
          </VStack>
        </StackItem>
        <Divider orientation="vertical" :style="dividerFill" />
        <StackItem size="fill">
          <VStack :gap="1">
            <Text type="label">
              Users
            </Text>
            <Text type="label">
              1,240
            </Text>
            <Text type="supporting" color="secondary">
              +8% vs last month
            </Text>
          </VStack>
        </StackItem>
        <Divider orientation="vertical" :style="dividerFill" />
        <StackItem size="fill">
          <VStack :gap="1">
            <Text type="label">
              Conversion
            </Text>
            <Text type="label">
              3.2%
            </Text>
            <Text type="supporting" color="secondary">
              -0.5% vs last month
            </Text>
          </VStack>
        </StackItem>
      </HStack>
    </Card>
  </Section>
</template>
