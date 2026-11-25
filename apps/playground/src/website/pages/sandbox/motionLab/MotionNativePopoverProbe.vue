<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onMounted, ref, useId} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import styles from './MotionLab.module.css';

const id = useId();
const popover = ref<HTMLElement | null>(null);
const hasPopover = ref(false);
const support = ref<readonly (readonly [string, boolean])[]>([]);

function supportsStartingStyle(): boolean {
  const style = document.createElement('style');
  document.head.append(style);
  try {
    if (!style.sheet) return false;
    const index = style.sheet.insertRule('@starting-style { .motion-popover-probe-feature { opacity: 0; } }');
    const rule = style.sheet.cssRules[index];
    return !!rule && rule.cssText.startsWith('@starting-style') && 'cssRules' in rule && (rule as CSSGroupingRule).cssRules.length === 1;
  } catch {
    return false;
  } finally {
    style.remove();
  }
}

onMounted(() => {
  hasPopover.value = typeof HTMLElement.prototype.showPopover === 'function';
  support.value = [
    ['popover', hasPopover.value],
    [':popover-open', CSS.supports('selector(:popover-open)')],
    ['allow-discrete', CSS.supports('transition-behavior', 'allow-discrete')],
    ['transition overlay', CSS.supports('transition', 'overlay 1s allow-discrete')],
    ['@starting-style', supportsStartingStyle()],
  ];
});

function open() {
  popover.value?.showPopover();
}
</script>

<template>
  <VStack :gap="2">
    <HStack :gap="2" wrap="wrap" v-align="center">
      <Button variant="secondary" size="sm" label="Open native popover" :is-disabled="!hasPopover" :aria-controls="id" :on-click="open" />
      <div :id="id" ref="popover" :hidden="!hasPopover" popover="auto" :class="styles.nativePopover">
        <Text type="supporting">A native popover transitioning <code>display</code> and <code>overlay</code> with <code>allow-discrete</code>, entering from <code>@starting-style</code>. This is the proposed implementation, not a mock-up of it.</Text>
      </div>
    </HStack>
    <HStack :gap="1" wrap="wrap">
      <Badge v-for="[name, ok] in support" :key="name" :variant="ok ? 'success' : 'error'" :label="`${name} ${ok ? 'yes' : 'no'}`" />
    </HStack>
    <Text type="supporting" color="secondary">Green across the row means the shared presence primitive can be built on the platform with no JS fallback, which is the question the spike exists to answer.</Text>
  </VStack>
</template>
