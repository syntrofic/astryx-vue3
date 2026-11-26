<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {HStack, Text, VStack} from '@syntrofic/core';
import {useTranslator} from '@syntrofic/core/i18n';
import ChartSwatch from './ChartSwatch.vue';
import {swatchVariantForType} from './swatch';
import type {ChartLegendProps} from './chrome.types';

const props = withDefaults(defineProps<ChartLegendProps>(), {items: () => [], position: 'bottom', alignment: 'start'});
const t = useTranslator();
const vertical = computed(() => props.position === 'start' || props.position === 'end');
const layout = computed(() => vertical.value
  ? {gap: 2, hAlign: props.alignment}
  : {gap: 4, justify: props.alignment, vAlign: 'center', wrap: 'wrap'});
</script>

<template>
  <VStack v-if="vertical && items.length" :gap="2" :h-align="alignment"
    role="list" :aria-label="t('@astryx.chartLegend.label')">
    <HStack v-for="(item, index) in items" :key="item.label + '-' + index" :gap="2" :vAlign="'center'" role="listitem">
      <ChartSwatch :color="item.color" :variant="swatchVariantForType(item.type)" />
      <Text type="supporting">{{ item.label }}</Text>
    </HStack>
  </VStack>
  <HStack v-else-if="items.length" :gap="4" :justify="alignment" :vAlign="'center'" wrap="wrap"
    role="list" :aria-label="t('@astryx.chartLegend.label')">
    <HStack v-for="(item, index) in items" :key="item.label + '-' + index" :gap="2" :vAlign="'center'" role="listitem">
      <ChartSwatch :color="item.color" :variant="swatchVariantForType(item.type)" />
      <Text type="supporting">{{ item.label }}</Text>
    </HStack>
  </HStack>
</template>
