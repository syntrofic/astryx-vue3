<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {HStack, StackItem, VStack} from '@syntrofic/core/Layout';
import {Section} from '@syntrofic/core/Section';
import {Skeleton} from '@syntrofic/core/Skeleton';
import {VisuallyHidden} from '@syntrofic/core';
import {useTranslator} from '@syntrofic/core/i18n';

withDefaults(defineProps<{
  kind: 'threads' | 'composer';
  container?: 'section' | 'card';
  actionCount?: number;
}>(), {container: 'section', actionCount: 0});
const t = useTranslator();
const avatarSize = 'calc(var(--spacing-6) + var(--spacing-1))';
const actionSize = 'var(--spacing-8)';
</script>

<template>
  <Card v-if="kind === 'composer'" variant="default" elevation="none" :padding="2" width="100%"
    class-name="astryx-comments__loading-composer" data-comments-loading="composer">
    <VStack :gap="2" width="100%">
      <Skeleton width="42%" height="var(--spacing-4)" :radius="1" :index="22" />
      <HStack :gap="1" align="center" justify="between" width="100%">
        <HStack :gap="0.5" align="center">
          <Skeleton v-for="action in actionCount" :key="action" :width="actionSize" :height="actionSize" :radius="2" :index="22 + action" />
        </HStack>
        <Skeleton :width="actionSize" :height="actionSize" :radius="2" :index="23 + actionCount" />
      </HStack>
    </VStack>
  </Card>
  <VStack v-else :gap="container === 'card' ? 0 : 2" width="100%" data-comments-loading="threads">
    <VisuallyHidden>{{ t('@astryx.comments.loading') }}</VisuallyHidden>
    <component v-for="index in [0, 1, 2]" :key="index" :is="container === 'card' ? Section : Card"
      :variant="container === 'card' ? 'transparent' : 'default'" :padding="3" width="100%"
      v-bind="container === 'card'
        ? {dividers: ['top', 'bottom'], style: {marginBlockStart: index ? 'calc(-1 * var(--border-width))' : undefined}}
        : {elevation: 'none'}">
      <HStack :gap="2" align="start" width="100%">
        <Skeleton :width="avatarSize" :height="avatarSize" radius="rounded" :index="index * 7" />
        <StackItem size="fill">
          <VStack :gap="1" width="100%">
            <HStack :gap="1" align="center" width="100%">
              <Skeleton :width="index === 0 ? '38%' : '30%'" height="var(--spacing-4)" :radius="1" :index="index * 7 + 1" />
              <Skeleton width="18%" height="var(--spacing-3)" :radius="1" :index="index * 7 + 2" />
            </HStack>
            <Skeleton width="96%" height="var(--spacing-4)" :radius="1" :index="index * 7 + 3" />
            <Skeleton :width="index === 0 ? '82%' : '68%'" height="var(--spacing-4)" :radius="1" :index="index * 7 + 4" />
            <Skeleton v-if="index === 0" width="54%" height="var(--spacing-4)" :radius="1" :index="index * 7 + 5" />
            <HStack :gap="1" align="center">
              <Skeleton width="calc(var(--spacing-8) + var(--spacing-4))" height="var(--spacing-6)" :radius="2" :index="index * 7 + 5" />
              <Skeleton width="var(--spacing-8)" height="var(--spacing-6)" :radius="2" :index="index * 7 + 6" />
            </HStack>
          </VStack>
        </StackItem>
      </HStack>
    </component>
  </VStack>
</template>

<style>
@layer astryx-base {
  .astryx-comments__loading-composer { border-radius: var(--radius-container); }
}
</style>
