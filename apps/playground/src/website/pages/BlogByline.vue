<script setup lang="ts">
import {computed} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {blogAuthor, blogDate, type BlogPost} from '../data/blog';
const props = defineProps<{post: BlogPost; full?: boolean}>();
const authors = computed(() => props.post.authors.map(blogAuthor));
</script>

<template>
  <VStack v-if="full" :gap="2">
    <HStack :gap="3" wrap="wrap" v-align="center">
      <a v-for="author in authors" :key="author.name" :href="author.href" class="blog-byline__author">
        <img :src="author.avatar" alt="" loading="lazy" />
        <VStack :gap="0">
          <Text type="supporting" weight="medium">{{ author.name }}</Text>
          <Text v-if="author.role" type="supporting" color="secondary">{{ author.role }}</Text>
        </VStack>
      </a>
    </HStack>
    <Text type="supporting" color="secondary">
      <time :datetime="post.date">{{ blogDate(post.date) }}</time> · {{ post.readingTimeMinutes }} min read
      <template v-if="post.updatedAt"> · Updated <time :datetime="post.updatedAt">{{ blogDate(post.updatedAt) }}</time></template>
    </Text>
  </VStack>
  <HStack v-else :gap="1" wrap="wrap" v-align="center">
    <img v-if="authors[0]" :src="authors[0].avatar" alt="" loading="lazy" />
    <Text type="supporting" color="secondary">
      {{ authors.map(author => author.name).join(', ') }} · <time :datetime="post.date">{{ blogDate(post.date) }}</time>
    </Text>
  </HStack>
</template>

<style scoped>
img {
  width: var(--size-element-xsm, 24px);
  height: var(--size-element-xsm, 24px);
  border-radius: 50%;
}
.blog-byline__author {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
}
</style>
