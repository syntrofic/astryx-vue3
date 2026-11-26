<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {isHTMLElement} from '../../composables/nodeType';
import type {DropdownMenuDrillIn} from './menuContext';

const props = defineProps<{
  stack: DropdownMenuDrillIn;
  setHost: (element: HTMLElement | null) => void;
}>();
const drilled = computed(() => props.stack.viewStack.length > 0);
function bindHost(element: unknown): void {
  props.setHost(isHTMLElement(element) ? element : null);
}
</script>

<template>
  <div
    class="astryx-dropdown-menu__drill-tree"
    :hidden="drilled"
    :inert="drilled || undefined">
    <slot />
  </div>
  <div :ref="bindHost" class="astryx-dropdown-menu__drill-tree" />
</template>

<style>
@layer astryx-base {
  .astryx-dropdown-menu__drill-tree {
    display: contents;
  }

  .astryx-dropdown-menu__drill-tree[hidden] {
    display: none;
  }
}
</style>
