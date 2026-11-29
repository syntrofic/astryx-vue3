<script setup lang="ts">
// Adapted from the Astryx v0.7.17 docsite not-found.tsx,
// © Meta Platforms, Inc. and affiliates (MIT).

/**
 * @file Branded 404 page for the docsite.
 * @input Site chrome, the sitemap page index, and the current hash path
 * @output Centered 404 heading with high-confidence destination suggestions
 * @position Fallback route rendered whenever no docsite page matches
 */
import {onBeforeUnmount, onMounted, shallowRef} from 'vue';
import {Center} from '@syntrofic/core/Center';
import {VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
import DidYouMean from '../components/DidYouMean.vue';
import type {PageCandidate} from '../components/didYouMean';
import {useSiteSection} from '../router';

useSiteSection('not-found');

const pages = shallowRef<readonly PageCandidate[]>([]);
const chromeHeight = shallowRef(48);

// The sitemap page index is a build/dev-published static file (see
// data/blog-publication.ts), deliberately kept out of the JS bundle: it is
// only ever needed here, and a failure degrades to no suggestions — exactly
// upstream's rendering when nothing similar exists.
let cancelled = false;
onMounted(async () => {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}sitemap-pages.json`);
    if (!response.ok) return;
    const data: unknown = await response.json();
    if (
      !cancelled &&
      Array.isArray(data) &&
      data.every(entry => typeof entry?.path === 'string' && typeof entry?.title === 'string')
    ) {
      pages.value = data;
    }
  } catch {
    // No index, no suggestions — the 404 itself still renders.
  }
});

// Upstream centers the content in the space between header and footer (the
// shell's flex column makes the footer visible without scrolling). The site
// footer here lives outside the routed page in static flow, so measure it and
// size the centering stage to fill exactly the remaining viewport — the fixed
// 48px header is cleared by the page padding, following the `.s-page` pattern.
let observer: ResizeObserver | undefined;
const measure = () => {
  const footer = document.querySelector('.s-footer')?.getBoundingClientRect().height ?? 0;
  chromeHeight.value = Math.round(48 + footer);
};
onMounted(() => {
  measure();
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure);
    const footer = document.querySelector('.s-footer');
    if (footer) observer.observe(footer);
  }
  window.addEventListener('resize', measure);
});
onBeforeUnmount(() => {
  cancelled = true;
  observer?.disconnect();
  window.removeEventListener('resize', measure);
});
</script>

<template>
  <div class="not-found">
    <div class="not-found__content" :style="{height: `calc(100dvh - ${chromeHeight}px)`}">
      <Center axis="both" height="100%">
        <VStack :gap="2" h-align="center">
          <Heading :level="1" type="display-1">404</Heading>
          <Text type="body" color="secondary">This page could not be found.</Text>
          <DidYouMean :pages="pages" />
        </VStack>
      </Center>
    </div>
  </div>
</template>

<style scoped>
/* Mirrors upstream not-found.module.css: shell flex column, content flex 1. */
.not-found {
  display: flex;
  flex-direction: column;
  width: 100%;
  /* The fixed site header, cleared the same way `.s-page` does. */
  padding-block-start: 48px;
}

.not-found__content {
  flex: 1 1 auto;
  width: 100%;
  /* Room for multi-line suggestions on small heights. */
  padding-block: 24px;
}
</style>
