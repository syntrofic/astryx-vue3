<script setup lang="ts">
import {computed} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {useTheme} from '@syntrofic/core/theme';
import {blogPath, type BlogPost} from '../../data/blog';
import AuthorByline from './AuthorByline.vue';
import BlogCover from './BlogCover.vue';

const props = withDefaults(defineProps<{post: BlogPost; feature?: boolean}>(), {feature: false});
const theme = useTheme();
const mode = computed<'light'|'dark'>(() => theme.mode);
const href = computed(() => `#${blogPath(props.post.slug)}`);
</script>

<template>
  <a :href="href" class="blog-card" :class="{'blog-card--feature': feature}" :aria-label="post.title">
    <div class="blog-card__cover"><BlogCover :post="post" :mode="mode" card :featured="feature" /></div>
    <VStack :gap="3" class="blog-card__copy">
      <VStack :gap="1">
        <Heading :level="feature ? 1 : 3" class="blog-card__title" :class="{'blog-card__title--feature': feature}">{{ post.title }}</Heading>
        <Text color="secondary" class="blog-card__excerpt" :class="{'blog-card__excerpt--feature': feature}">{{ post.description }}</Text>
      </VStack>
      <div class="blog-card__byline"><AuthorByline :post="post" variant="compact" /></div>
    </VStack>
  </a>
</template>

<style scoped>
.blog-card { display: flex; flex-direction: column; gap: var(--spacing-3); height: 100%; color: inherit; text-decoration: none; border-radius: var(--radius-container); }
.blog-card--feature { gap: var(--spacing-4); }
.blog-card__cover { overflow: hidden; border-radius: var(--radius-container); }
.blog-card__copy { padding-inline: 0; }
.blog-card__title { font-size: var(--text-heading-3-size); line-height: var(--text-heading-3-leading); }
.blog-card__title--feature { font-size: var(--text-heading-3-size); line-height: var(--text-heading-3-leading); }
.blog-card__excerpt { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
@media (min-width: 720px) {
  .blog-card__title--feature { font-size: var(--text-heading-1-size); line-height: var(--text-heading-1-leading); }
  .blog-card__excerpt--feature { font-size: var(--text-large-size); line-height: var(--text-large-leading); }
}
@media (hover: hover) {
  .blog-card:hover .blog-card__cover { background: color-mix(in srgb, currentColor 5%, transparent); }
  .blog-card:hover .blog-card__excerpt,
  .blog-card:hover .blog-card__byline { color: var(--color-text-primary); }
}
</style>
