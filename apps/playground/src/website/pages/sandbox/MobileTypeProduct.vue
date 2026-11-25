<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {Avatar} from '@syntrofic/core/Avatar';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';

const features = ['Capability-based mobile adaptation', 'Readable 16px input floor', 'Zero desktop change'];
</script>

<template>
  <Card :padding="5">
    <VStack :gap="4">
      <HStack :gap="2" v-align="center" justify="between">
        <Badge variant="green" label="New" />
        <Text type="supporting" color="secondary">v2.4 · Design system</Text>
      </HStack>
      <VStack :gap="1">
        <Text type="supporting" color="secondary">ASTRYX · TYPOGRAPHY</Text>
        <Text type="display-1">Scale</Text>
        <Text type="display-3">Type that scales</Text>
      </VStack>
      <VStack :gap="2">
        <Heading :level="1">Design at every scale</Heading>
        <Text type="large" color="secondary">One type scale, tuned for touch.</Text>
      </VStack>
      <Text type="body" color="secondary">
        Astryx gives your team a shared visual language with flexible tokens, accessible components,
        and a type scale that responds to every device — from a dense desktop table to a phone in one hand.
      </Text>
      <Divider />
      <VStack :gap="2">
        <Heading :level="4">What's included</Heading>
        <VStack :gap="1">
          <HStack v-for="feature in features" :key="feature" :gap="2" v-align="center">
            <Icon icon="check" size="sm" color="green" />
            <Text type="body">{{ feature }}</Text>
          </HStack>
        </VStack>
      </VStack>
      <Divider />
      <TextInput label="Email" placeholder="you@example.com" />
      <HStack :gap="3" v-align="center" justify="between" wrap="wrap">
        <HStack :gap="2" v-align="center">
          <Avatar name="Ada Lovelace" size="sm" />
          <VStack :gap="0">
            <Text type="label">Ada Lovelace</Text>
            <Text type="supporting" color="secondary">Maintainer</Text>
          </VStack>
        </HStack>
        <HStack :gap="2" v-align="center" wrap="wrap">
          <Button label="Docs" variant="secondary" size="sm" />
          <Button label="Get started" variant="primary" size="sm" />
        </HStack>
      </HStack>
      <Text type="code">npm install @astryxdesign/core</Text>
    </VStack>
  </Card>
</template>
