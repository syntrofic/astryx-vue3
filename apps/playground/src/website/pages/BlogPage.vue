<script setup lang="ts">
import {computed, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {createMarkdownHeadingLinks, Markdown} from '@syntrofic/core/Markdown';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {BLOG_POSTS, BLOG_TYPES, blogLink, blogMarkdown, blogPath, blogTypeLabel, blogPublicPath} from '../data/blog';
import {useSiteSection} from '../router';
import BlogCover from './BlogCover.vue';
import BlogByline from './BlogByline.vue';
import BlogArticleHeading from './BlogArticleHeading.vue';

const props = withDefaults(defineProps<{docSlug?: string; mode?: 'light' | 'dark'}>(), {mode: 'light'});
const activeType = ref('all');
const headingPlugins = [createMarkdownHeadingLinks()];
const articleComponents = {heading: BlogArticleHeading};
const post = computed(() => BLOG_POSTS.find(item => item.slug === props.docSlug));
const types = BLOG_TYPES.map(([value, label]) => ({
  value, label, count: BLOG_POSTS.filter(post => post.type === value).length,
})).filter(type => type.count > 0);
const visible = computed(() => activeType.value === 'all'
  ? BLOG_POSTS : BLOG_POSTS.filter(item => item.type === activeType.value));
function chooseType(type: string | string[] | null): void {
  activeType.value = typeof type === 'string' ? type : 'all';
}

function articleText(body: string, slug: string): string {
  return blogMarkdown(body.replace(/^(\s*```tsx) live\s*$/gm, '$1'), slug, props.mode);
}

useSiteSection('blog');
</script>

<template>
  <div class="s-page blog-page">
    <div class="site-container blog-page__content">
      <VStack v-if="!docSlug" :gap="10">
        <VStack :gap="2">
          <Heading :level="1" type="display-1" justify="center">Blog</Heading>
          <Text color="secondary" justify="center">Releases, guides, and stories on building Astryx for humans and agents.</Text>
          <a :href="blogPublicPath('rss.xml')" type="application/rss+xml" class="s-text-link blog-page__feed">RSS feed</a>
        </VStack>
        <ToggleButtonGroup v-if="types.length > 1" label="Filter posts by type"
          :value="activeType" :on-change="chooseType" class="blog-page__filters">
          <ToggleButton value="all" :label="`All (${BLOG_POSTS.length})`" />
          <ToggleButton v-for="type in types" :key="type.value" :value="type.value"
            :label="`${type.label} (${type.count})`" />
        </ToggleButtonGroup>
        <div v-if="visible.length" class="blog-page__grid">
          <article v-for="(item, index) in visible" :key="item.slug"
            :class="{'blog-page__featured': activeType === 'all' && index === 0}">
            <a class="blog-page__card" :href="`#${blogPath(item.slug)}`">
              <BlogCover :post="item" :mode="mode" card :featured="activeType === 'all' && index === 0" />
              <Text type="supporting" color="secondary">{{ blogTypeLabel(item.type) }}</Text>
              <Heading :level="2" :type="activeType === 'all' && index === 0 ? 'display-2' : undefined">{{ item.title }}</Heading>
              <Text color="secondary">{{ item.description }}</Text>
              <BlogByline :post="item" />
            </a>
          </article>
        </div>
        <EmptyState v-else title="No posts yet" description="Check back soon for releases, guides, and stories." />
      </VStack>

      <article v-else-if="post" :key="post.slug" class="blog-page__article">
        <VStack :gap="10">
          <VStack :gap="4">
            <nav aria-label="Breadcrumb" class="blog-page__breadcrumb">
              <a href="#/blog" class="s-text-link">Blog</a>
              <span aria-hidden="true"> / </span>
              <span aria-current="page">{{ blogTypeLabel(post.type) }}</span>
            </nav>
            <Heading :level="1" type="display-1">{{ post.title }}</Heading>
            <Markdown class="blog-page__dek" :children="blogMarkdown(post.dek ?? post.description, post.slug, mode)" />
            <BlogByline :post="post" full />
            <Divider />
          </VStack>
          <BlogCover :post="post" :mode="mode" />
          <Markdown class="blog-page__body" :children="articleText(post.body, post.slug)"
            :heading-level-start="2" :plugins="headingPlugins" :components="articleComponents" />
          <HStack :gap="1" wrap="wrap">
            <Badge v-for="tag in post.tags" :key="tag" :label="tag" variant="neutral" />
          </HStack>
          <VStack v-if="post.relatedDocs?.length" :gap="3">
            <Divider />
            <Heading :level="2" type="display-3">Related</Heading>
            <div class="blog-page__related">
              <a v-for="related in post.relatedDocs" :key="related.href" :href="blogLink(related.href, post.slug)"
                class="s-text-link">{{ related.title }}</a>
            </div>
          </VStack>
          <HStack :gap="3" wrap="wrap">
            <a :href="blogPublicPath(`blog/${post.slug}.txt`)" type="text/plain" class="s-text-link">Plain text</a>
            <a :href="`https://astryx.atmeta.com/blog/${post.slug}`" class="s-text-link">Read on Astryx</a>
          </HStack>
        </VStack>
      </article>
      <EmptyState v-else title="Post not found">
        <template #actions><a href="#/blog" class="s-text-link">All posts</a></template>
      </EmptyState>
    </div>
  </div>
</template>

<style scoped>
.blog-page {
  background: var(--color-background-surface);
}
.blog-page .blog-page__content {
  max-width: 848px;
  padding-block: var(--spacing-6) var(--spacing-10);
}
.blog-page__article {
  max-width: 752px;
  margin-inline: auto;
}
.blog-page__filters {
  flex-wrap: wrap;
  justify-content: center;
}
.blog-page__feed {
  align-self: center;
}
.blog-page__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr));
  gap: var(--spacing-10) var(--spacing-5);
}
.blog-page__featured {
  grid-column: 1 / -1;
}
.blog-page__card {
  display: grid;
  gap: var(--spacing-2);
}
.blog-page__card:hover :deep(h2) {
  text-decoration: underline;
}
.blog-page__breadcrumb {
  display: flex;
  gap: var(--spacing-1);
}
.blog-page__dek {
  --text-body-size: 1.25rem;
  --text-body-leading: 2rem;
}
.blog-page__body {
  --text-body-size: 1.0625rem;
  --text-body-leading: 1.6470588235;
}
.blog-page__body :deep([id]) {
  scroll-margin-block-start: 64px;
}
.blog-page__related {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: var(--spacing-2);
}
.blog-page__related a {
  display: block;
  border-radius: var(--radius-container);
  padding: var(--spacing-3);
  background: var(--color-background-muted);
}
</style>
