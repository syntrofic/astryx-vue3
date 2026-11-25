<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed} from 'vue';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {useMediaQuery} from '@syntrofic/core/composables';
import MotionControlRail from './MotionControlRail.vue';
import MotionLabNavigation from './MotionLabNavigation.vue';
import {motionLabLocalPage} from './motionLabNavigation';
import {provideMotionLab} from './motionLabStore';
import styles from './MotionLab.module.css';

const props = defineProps<{docSlug: string}>();
const {scope, reducedMotion} = provideMotionLab();
const narrow = useMediaQuery('(max-width: 719px)');
const page = computed(() => motionLabLocalPage(props.docSlug));
</script>

<template>
  <div ref="scope" :class="styles.scope" class="motion-lab-shell" :data-reduced-motion="reducedMotion" :data-narrow="narrow">
    <aside v-if="!narrow" class="motion-lab-shell__nav"><MotionLabNavigation :doc-slug="docSlug" /></aside>
    <div class="motion-lab-shell__workbench">
      <div v-if="narrow" class="motion-lab-shell__collapsed-nav">
        <Collapsible :key="docSlug" trigger="Motion Lab pages" :default-is-open="false">
          <MotionLabNavigation :doc-slug="docSlug" />
        </Collapsible>
      </div>
      <MotionControlRail />
      <component :is="page" v-if="page" :key="docSlug" />
    </div>
  </div>
</template>

<style scoped>
.motion-lab-shell { --astryx-header-offset: 48px; display: grid; grid-template-columns: 228px minmax(0, 1fr); inline-size: 100%; }
.motion-lab-shell[data-narrow='true'] { grid-template-columns: minmax(0, 1fr); }
.motion-lab-shell__nav { position: sticky; align-self: start; inset-block-start: var(--astryx-header-offset);
  max-block-size: calc(100dvh - var(--astryx-header-offset)); overflow: auto; border-inline-end: 1px solid var(--color-border); }
.motion-lab-shell__workbench { min-inline-size: 0; }
.motion-lab-shell__collapsed-nav { padding-inline: 12px; border-block-end: 1px solid var(--color-border); }
</style>
