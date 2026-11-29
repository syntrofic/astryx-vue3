<script setup lang="ts">
// Adapted from Astryx v0.7.17 components/DidYouMean.tsx,
// © Meta Platforms, Inc. and affiliates (MIT).

/**
 * @file Suggested destinations for a missing docsite page.
 * @input Current pathname and canonical pages exported by the sitemap
 * @output High-confidence navigation links when a likely destination exists
 * @position Client-side recovery UI within the 404 page
 */
import {computed} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {Link} from '@syntrofic/core/Link';
import {Text} from '@syntrofic/core/Text';
import {currentPath} from '../router';
import {findSimilarPages, type PageCandidate} from './didYouMean';

const props = defineProps<{pages: readonly PageCandidate[]}>();

// Upstream ranks the request pathname; the hash-routed equivalent is the
// current hash path. `findSimilarPages` already strips query and fragment.
const suggestions = computed(() => findSimilarPages(currentPath.value, props.pages));
</script>

<template>
  <!-- Interactive surface, so suggestions re-anchor canonical paths into the
       hash router (`#/docs/...`); the sitemap itself stays canonical. -->
  <VStack v-if="suggestions.length > 0" :gap="1" h-align="center">
    <Text type="body" color="secondary">Did you mean?</Text>
    <Link
      v-for="suggestion in suggestions"
      :key="suggestion.path"
      :href="`#${suggestion.path}`"
      is-standalone>
      {{ suggestion.title }}
    </Link>
  </VStack>
</template>
