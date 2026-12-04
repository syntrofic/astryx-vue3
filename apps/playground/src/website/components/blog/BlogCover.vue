<script setup lang="ts">
import {computed} from 'vue';
import {AspectRatio} from '@syntrofic/core/AspectRatio';
import {Text} from '@syntrofic/core/Text';
import {blogImage, blogRelease, type BlogPost} from '../../data/blog';
import {BRAND_MARK} from '../../site/brandMarks';
import BlogCoverArt from './BlogCoverArt.vue';
const props = defineProps<{post: BlogPost; mode: 'light' | 'dark'; card?: boolean; featured?: boolean}>();
const release = computed(() => blogRelease(props.post.title));
</script>

<template>
  <AspectRatio v-if="post.coverImage || release || card" :ratio="16 / 9" class="blog-cover">
    <img v-if="post.coverImage" :src="blogImage(post.coverImage, mode)" :alt="post.coverAlt ?? ''" loading="lazy" />
    <div v-else-if="release" class="blog-cover__release" aria-hidden="true">
      <div class="blog-cover__content">
        <div class="blog-cover__version">
          <template v-for="(segment, index) in release?.split('.')" :key="index">
            <span v-if="index" class="blog-cover__mark" v-html="BRAND_MARK" />
            <Text type="code" weight="semibold" class="blog-cover__segment">{{ segment }}</Text>
          </template>
        </div>
        <Text type="code" color="secondary" class="blog-cover__package">{{ post.releasePackage ?? '@astryxdesign/core' }}</Text>
      </div>
    </div>
    <BlogCoverArt v-else :seed="post.slug" :feature="featured" />
  </AspectRatio>
</template>

<style scoped>
.blog-cover {
  display: block;
  overflow: hidden;
  /* Official draws a 1px border as an overlay so the 16/9 image stays full size. */
  border: 0;
  outline: 1px solid var(--color-border);
  outline-offset: -1px;
  border-radius: var(--radius-container);
  background: var(--color-background-muted);
}
.blog-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.blog-cover__release {
  width: 100%;
  height: 100%;
  container-type: size;
  background-color: var(--astryx-marketing-feature-card-bg, #e6f0ff);
  color-scheme: light;
  display: flex;
  align-items: center;
  justify-content: center;
  user-select: none;
}
.blog-cover__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.8cqw;
}
.blog-cover__version {
  display: flex;
  align-items: center;
  gap: 1.1cqw;
}
.blog-cover__version :deep(.blog-cover__segment) {
  color: var(--color-brand);
  font-size: 14.7cqw !important;
  line-height: 1;
}
.blog-cover__mark {
  color: var(--color-brand);
  width: 3.3cqw;
  height: 3.3cqw;
  transform: translateY(2.1cqw);
}
.blog-cover__mark :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
}
.blog-cover__content :deep(.blog-cover__package) {
  font-size: 2.3cqw !important;
}
</style>
