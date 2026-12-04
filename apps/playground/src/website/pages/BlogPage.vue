<script setup lang="ts">
import {computed, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {BreadcrumbItem, Breadcrumbs} from '@syntrofic/core/Breadcrumbs';
import {Icon} from '@syntrofic/core/Icon';
import {Link} from '@syntrofic/core/Link';
import {createMarkdownHeadingLinks} from '@syntrofic/core/Markdown/plugins';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Divider} from '@syntrofic/core/Divider';
import {EmptyState} from '@syntrofic/core/EmptyState';
import {Markdown} from '@syntrofic/core/Markdown';
import {Section} from '@syntrofic/core/Section';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {ToggleButton, ToggleButtonGroup} from '@syntrofic/core/ToggleButton';
import {BLOG_POSTS, BLOG_TYPES, blogLink, blogPath, blogTypeLabel, type BlogPost} from '../data/blog';
import {useRoute, useSiteSection} from '../router';
import BlogCard from '../components/blog/BlogCard.vue';
import AuthorByline from '../components/blog/AuthorByline.vue';
import BlogCover from '../components/blog/BlogCover.vue';
import BlogThemedImage from '../components/blog/BlogThemedImage.vue';

const props = withDefaults(defineProps<{docSlug?: string; mode?: 'light'|'dark'}>(), {docSlug: '', mode: 'light'});
useSiteSection('blog');
useRoute();
const activeType = ref<'all'|string>('all');
// Production (astryx.atmeta.com) lists published posts only; drafts stay reachable by slug.
const published = computed(() => BLOG_POSTS.filter(entry => !entry.draft));
const types = computed(() => BLOG_TYPES.map(([value]) => value).filter(type => published.value.some(post => post.type === type)));
const counts = computed(() => Object.fromEntries([['all', published.value.length], ...types.value.map(type => [type, published.value.filter(post => post.type === type).length])]));
const filtered = computed(() => activeType.value === 'all' ? published.value : published.value.filter(post => post.type === activeType.value));
const feature = computed(() => activeType.value === 'all' ? filtered.value[0] : undefined);
const rest = computed(() => feature.value ? filtered.value.slice(1) : filtered.value);
const post = computed(() => props.docSlug ? BLOG_POSTS.find(entry => entry.slug === props.docSlug) : undefined);
function prepareMarkdown(markdown: string, slug: string): string {
  const segment = /(```[\s\S]*?```|`[^`]+?`)|(?<!!)\[([^\]]*?)\]\(([^\s)]+)\)/g;
  return markdown.replace(segment, (match, code: string|undefined, _label: string, url: string) =>
    code ? match : match.replace(url, blogLink(url, slug)));
}
const body = computed(() => post.value ? prepareMarkdown(post.value.body, post.value.slug) : '');
// Upstream BlogPostBody overrides only images; fenced code uses Markdown's own CodeBlock.
const markdownComponents = {image: BlogThemedImage};
const markdownPlugins = [createMarkdownHeadingLinks()];
/** Inline `[label](url)` links in a post dek (upstream renders it with MarkdownText). */
function inlineMarkdown(text: string): {text: string; href?: string}[] {
  const parts: {text: string; href?: string}[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[([^\]]+)\]\(([^\s)]+)\)/g)) {
    if (m.index! > last) parts.push({text: text.slice(last, m.index)});
    parts.push({text: m[1], href: m[2]});
    last = m.index! + m[0].length;
  }
  if (last < text.length) parts.push({text: text.slice(last)});
  return parts;
}
function relatedHref(href: string, slug: string) { return blogLink(href, slug); }
</script>

<template>
  <Section v-if="!docSlug" :max-width="800" :padding="6" class="s-page blog-page blog-index">
    <VStack :gap="10">
      <VStack :gap="2">
        <Heading :level="1" type="display-1" justify="center">Blog</Heading>
        <Text weight="normal" color="secondary" justify="center">Releases, guides, and stories on building Astryx for humans and agents.</Text>
      </VStack>
      <ToggleButtonGroup v-if="types.length > 1" label="Filter posts by type" :value="activeType" class="blog-index__filters"
        @change="activeType = String($event ?? 'all')">
        <ToggleButton value="all" :label="`All (${counts.all ?? 0})`" />
        <ToggleButton v-for="type in types" :key="type" :value="type" :label="`${blogTypeLabel(type)} (${counts[type] ?? 0})`" />
      </ToggleButtonGroup>
      <EmptyState v-if="filtered.length === 0" title="No posts yet" description="Check back soon for releases, guides, and stories." />
      <VStack v-else :gap="10">
        <BlogCard v-if="feature" :post="feature" feature />
        <div v-if="rest.length" class="blog-index__grid">
          <BlogCard v-for="entry in rest" :key="entry.slug" :post="entry" />
        </div>
      </VStack>
    </VStack>
  </Section>

  <Section v-else-if="post" :max-width="800" :padding="6" class="s-page blog-page blog-article">
    <article>
      <VStack :gap="10">
        <VStack :gap="4">
          <Breadcrumbs>
            <BreadcrumbItem href="#/blog">Blog</BreadcrumbItem>
            <BreadcrumbItem :is-current="true">{{ blogTypeLabel(post.type) }}</BreadcrumbItem>
          </Breadcrumbs>
          <Heading :level="1" type="display-1">{{ post.title }}</Heading>
          <Text type="large" weight="normal" color="secondary" class="blog-article__dek"><template v-for="(part, i) in inlineMarkdown(post.dek ?? post.description)" :key="i"><Link v-if="part.href" :href="blogLink(part.href, post.slug)" type="large" weight="normal" :has-underline="true">{{ part.text }}</Link><template v-else>{{ part.text }}</template></template></Text>
          <AuthorByline :post="post" variant="full" />
          <Divider />
        </VStack>
        <BlogCover :post="post" :mode="mode" :featured="true" />
        <Markdown :children="body" :components="markdownComponents" :plugins="markdownPlugins" :heading-level-start="2" content-width="100%" class="blog-article__body" />
        <div v-if="post.tags.length" class="blog-article__tags"><Badge v-for="tag in post.tags" :key="tag" :label="tag" variant="neutral" /></div>
        <template v-if="post.relatedDocs?.length">
          <VStack :gap="6">
            <Divider />
            <Heading :level="2" type="display-3">Related</Heading>
            <div class="blog-article__related">
              <ClickableCard v-for="doc in post.relatedDocs" :key="doc.href" :label="doc.title" :href="relatedHref(doc.href, post.slug)" :padding="3" variant="muted">
                <div class="blog-article__related-row"><Text type="body" weight="medium">{{ doc.title }}</Text><Icon icon="chevronRight" size="sm" color="secondary" /></div>
              </ClickableCard>
            </div>
          </VStack>
        </template>
      </VStack>
    </article>
  </Section>
  <Section v-else :max-width="800" :padding="6"><EmptyState title="Post not found" description="The blog post you are looking for does not exist." /></Section>
</template>

<style scoped>
.blog-index { margin-inline: auto; display: block; }
.blog-index__filters { flex-wrap: wrap; justify-content: center; }
.blog-index__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); column-gap: var(--spacing-5); row-gap: var(--spacing-10); }
.blog-article { margin-inline: auto; display: block; --text-body-size: 17px; --text-body-leading: 1.6470588235294118; --text-large-size: 20px; --text-large-leading: 1.6; }
.blog-article__dek { font-size: 20px; line-height: 32px; }
.blog-article__body { font-size: 17px; line-height: 1.6470588235294118; }
.blog-article__body :deep(.astryx-markdown-paragraph),
.blog-article__body :deep(p),
.blog-article__body :deep(li) { font-size: 17px; line-height: 1.6470588235294118; }
.blog-article__related { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr)); gap: var(--spacing-2); }
.blog-article__related-row { display: flex; align-items: center; justify-content: space-between; gap: var(--spacing-2); }
.blog-article__breadcrumb { font-size: var(--text-supporting-size); color: var(--color-text-secondary); }
.blog-article__breadcrumb a { color: inherit; text-decoration: none; }
.blog-article__breadcrumb strong { color: var(--color-text-primary); font-weight: 600; }
.blog-article__body :deep(.astryx-markdown-paragraph + .blog-themed-image),
.blog-article__body :deep(.blog-themed-image + .astryx-markdown-paragraph) { margin-block-start: var(--spacing-8); }
.blog-article__body :deep(.blog-themed-image + .blog-themed-image) { margin-block-start: var(--spacing-6); }
.blog-article__tags { display: flex; flex-wrap: wrap; gap: var(--spacing-1); }
</style>
