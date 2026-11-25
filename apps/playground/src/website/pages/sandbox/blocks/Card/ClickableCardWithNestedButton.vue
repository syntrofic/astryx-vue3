<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useToast} from '@syntrofic/core/Toast';

const toast = useToast();
</script>

<template>
  <ClickableCard label="Product" href="#" :width="320">
    <VStack :gap="3">
      <VStack :gap="1">
        <Heading :level="4">Wireless Headphones</Heading>
        <Text type="body" color="secondary">$79.99</Text>
      </VStack>
      <Button label="Add to cart" variant="primary"
        :on-click="() => toast({body: 'Demo: Wireless Headphones would be added to your cart here'})" />
    </VStack>
  </ClickableCard>
</template>
