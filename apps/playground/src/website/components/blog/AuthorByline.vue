<script setup lang="ts">
import {computed} from 'vue';
import {Divider} from '@syntrofic/core/Divider';
import {HStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {blogAuthor, blogDate, type BlogPost} from '../../data/blog';

const props = withDefaults(defineProps<{post: BlogPost; variant?: 'compact' | 'full'}>(), {variant: 'compact'});
const authors = computed(() => props.post.authors.map(blogAuthor));
const full = computed(() => props.variant === 'full');
const avatarSize = computed(() => full.value ? 36 : 20);
function sizedAvatar(src: string) {
  return src.includes('github.com/') && src.includes('.png?size=') ? src.replace(/size=\d+/, `size=${avatarSize.value}`) : src;
}
</script>

<template>
  <HStack :gap="full ? 4 : 2" v-align="center" wrap="wrap" class="author-byline">
    <template v-if="authors.length">
      <span class="author-byline__avatars">
        <img v-for="author in authors" :key="author.name" :src="sizedAvatar(author.avatar)" :alt="author.name" :width="avatarSize" :height="avatarSize" loading="lazy" />
      </span>
      <Text :type="full ? 'body' : 'supporting'" color="secondary">
        <template v-for="(author, index) in authors" :key="author.name">{{ index ? ', ' : '' }}<a v-if="full && author.href" :href="author.href" target="_blank" rel="noopener noreferrer" class="author-byline__link">{{ author.name }}</a><template v-else>{{ author.name }}</template></template>
      </Text>
      <Divider orientation="vertical" class="author-byline__divider" />
    </template>
    <Text :type="full ? 'body' : 'supporting'" color="secondary"><time :datetime="post.date">{{ blogDate(post.date) }}</time></Text>
    <template v-if="full && post.updatedAt"><Divider orientation="vertical" class="author-byline__divider" /><Text type="body" color="secondary">Updated <time :datetime="post.updatedAt">{{ blogDate(post.updatedAt) }}</time></Text></template>
    <template v-if="post.readingTimeMinutes"><Divider orientation="vertical" class="author-byline__divider" /><Text :type="full ? 'body' : 'supporting'" color="secondary">{{ post.readingTimeMinutes }} min read</Text></template>
  </HStack>
</template>

<style scoped>
.author-byline__avatars { display: inline-flex; align-items: center; }
.author-byline__avatars img { border-radius: 50%; display: block; border: 1px solid var(--color-background-surface); }
.author-byline__avatars img + img { margin-inline-start: -6px; }
.author-byline__divider { height: .75em; }
.author-byline__link { color: inherit; text-decoration: none; }
.author-byline__link:hover { text-decoration: underline; }
</style>
