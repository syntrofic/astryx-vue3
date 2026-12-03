<script setup lang="ts">
import {computed} from 'vue';
import {Avatar} from '@syntrofic/core/Avatar';
import {AvatarGroup} from '@syntrofic/core/AvatarGroup';
import {Divider} from '@syntrofic/core/Divider';
import {Link} from '@syntrofic/core/Link';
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
  <HStack :gap="full ? 4 : 2" vAlign="center" class="author-byline">
    <template v-if="authors.length">
      <AvatarGroup :size="full ? 'md' : 'xsm'">
        <Avatar v-for="author in authors" :key="author.name" :src="sizedAvatar(author.avatar)" :name="author.name" />
      </AvatarGroup>
      <Text :type="full ? 'body' : 'supporting'" color="secondary">
        <template v-for="(author, index) in authors" :key="author.name">{{ index ? ', ' : '' }}<Link v-if="full && author.href" :href="author.href" type="body" color="secondary" target="_blank" rel="noopener noreferrer">{{ author.name }}</Link><template v-else>{{ author.name }}</template></template>
      </Text>
      <Divider orientation="vertical" class="author-byline__divider" />
    </template>
    <Text :type="full ? 'body' : 'supporting'" color="secondary"><time :datetime="post.date">{{ blogDate(post.date) }}</time></Text>
    <template v-if="full && post.updatedAt"><Divider orientation="vertical" class="author-byline__divider" /><Text type="body" color="secondary">Updated <time :datetime="post.updatedAt">{{ blogDate(post.updatedAt) }}</time></Text></template>
    <template v-if="post.readingTimeMinutes"><Divider orientation="vertical" class="author-byline__divider" /><Text :type="full ? 'body' : 'supporting'" color="secondary">{{ post.readingTimeMinutes }} min read</Text></template>
  </HStack>
</template>

<style scoped>
.author-byline__divider { height: .75em; }
</style>
