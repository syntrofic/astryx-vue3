<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {useTemplateRef, watch} from 'vue';
import {focusOutlineProps} from '@syntrofic/core';
import {animatorFor} from '@syntrofic/core/internal/touch';
import {navigation, springs} from './navigationMotion';

const props = defineProps<{title: string; hidden: boolean}>();
const titleElement = useTemplateRef<HTMLElement>('title');
const focus = focusOutlineProps.focusVisible();

watch([titleElement, () => props.hidden], ([element, hidden], [previous]) => {
  if (!element) return;
  const animator = animatorFor(element);
  const target = {opacity: hidden ? 0 : 1, y: hidden ? navigation.inlineTitleRise : 0};
  if (element === previous) animator.animate(target, {spring: springs.navigationBarElements});
  else animator.set(target);
}, {flush: 'post'});
</script>

<template>
  <h2 ref="title" v-bind="focus" tabindex="-1" :aria-hidden="hidden || undefined">{{ title }}</h2>
</template>
