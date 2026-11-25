<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

import {ArrowRightIcon} from './arrowRightIcon';
</script>

<template>
  <VStack :gap="6" h-align="center">
    <VStack :gap="3" h-align="center">
      <Heading :level="1" type="display-2" justify="center" text-wrap="balance">
        Little joys, everywhere you go
      </Heading>
      <Text type="body" color="secondary" justify="center" text-wrap="balance">
        Sometimes all it takes is one small thing to turn your whole day around.
      </Text>
    </VStack>
    <HStack :gap="3">
      <Button label="Get started" variant="primary" href="#" @click.prevent>
        <template #end-content>
          <Icon :icon="ArrowRightIcon" size="sm" color="inherit" class="tpl-hero__arrow" />
        </template>
      </Button>
      <Button label="Learn more" variant="secondary" href="#" @click.prevent />
    </HStack>
  </VStack>
</template>

<style scoped>
.tpl-hero__arrow:dir(rtl) { transform: scaleX(-1); }
</style>
